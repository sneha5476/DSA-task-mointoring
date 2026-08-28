import uuid
import jwt
import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.config import settings
from app.core.database import get_db
from app.models.database import Profile, TaskAssignment

# Extracts "Bearer <token>" header
reusable_oauth2 = HTTPBearer()
_jwks_cache = None


async def _decode_supabase_token(token: str) -> dict:
    global _jwks_cache
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg")

    if algorithm == "HS256":
        key = settings.SUPABASE_JWT_SECRET
    elif algorithm in ("RS256", "ES256"):
        if not settings.SUPABASE_URL or "placeholder" in settings.SUPABASE_URL:
            raise jwt.InvalidKeyError("Supabase URL is not configured for JWKS verification.")
        if _jwks_cache is None:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json")
                response.raise_for_status()
                _jwks_cache = response.json()
        jwks = jwt.PyJWKSet.from_dict(_jwks_cache)
        matching_keys = [key for key in jwks.keys if key.algorithm_name == algorithm and (not header.get("kid") or key.key_id == header["kid"])]
        if not matching_keys:
            raise jwt.InvalidKeyError("No matching Supabase signing key was found.")
        key = matching_keys[0].key
    else:
        raise jwt.InvalidAlgorithmError("Unsupported Supabase token signing algorithm.")

    return jwt.decode(token, key, algorithms=[algorithm], options={"verify_aud": False})

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(reusable_oauth2),
    db: AsyncSession = Depends(get_db)
) -> Profile:
    token = credentials.credentials
    try:
        payload = await _decode_supabase_token(token)
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token is missing the subject ('sub') claim."
            )
    except (jwt.PyJWTError, httpx.HTTPError) as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Could not validate credentials: {str(e)}"
        )

    # Resolve profile via DB, fallback to Supabase REST API
    profile = None
    try:
        result = await db.execute(select(Profile).where(Profile.id == user_id))
        profile = result.scalar_one_or_none()
    except Exception:
        # Fallback to Supabase REST API if DB engine is unreachable
        from app.services.supabase_service import fetch_profile_from_supabase
        supa_prof = await fetch_profile_from_supabase(user_id)
        if supa_prof:
            profile = Profile(
                id=uuid.UUID(supa_prof['id']),
                name=supa_prof.get('name', 'User'),
                email=supa_prof.get('email', payload.get('email', '')),
                role=supa_prof.get('role', 'USER')
            )
        else:
            profile = Profile(
                id=uuid.UUID(user_id),
                name=payload.get('user_metadata', {}).get('name', 'User'),
                email=payload.get('email', ''),
                role=payload.get('user_metadata', {}).get('role', 'USER')
            )
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User profile not initialized in database."
        )
        
    return profile

async def get_current_admin(
    current_user: Profile = Depends(get_current_user)
) -> Profile:
    if current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Admin role required."
        )
    return current_user

async def get_user_task(
    task_id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> TaskAssignment:
    """
    Fetches a task assignment and validates ownership or admin access.
    Returns the task assignment database object if verification passes.
    """
    result = await db.execute(select(TaskAssignment).where(TaskAssignment.id == task_id))
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task assignment not found."
        )
        
    # Validation: Only the owner (the assigned user) or an Admin can access/modify the task
    if task.user_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: You do not own this task assignment."
        )
        
    return task
