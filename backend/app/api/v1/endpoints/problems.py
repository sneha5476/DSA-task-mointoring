import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user, get_current_admin
from app.models.database import Profile
from app.schemas.problem import ProblemCreate, ProblemUpdate, ProblemResponse

router = APIRouter()

@router.get("/", response_model=List[ProblemResponse])
async def list_problems(
    difficulty: Optional[str] = None,
    topic: Optional[str] = None,
    search: Optional[str] = None,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Core logic: Users see only PUBLISHED problems, Admins see all.
    # Placeholder response to verify routing setup
    return []

@router.post("/", response_model=ProblemResponse, status_code=status.HTTP_201_CREATED)
async def create_problem(
    payload: ProblemCreate,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Placeholder response to verify routing setup
    raise HTTPException(status_code=501, detail="Not Implemented")

@router.get("/{id}", response_model=ProblemResponse)
async def get_problem(
    id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Placeholder response to verify routing setup
    raise HTTPException(status_code=501, detail="Not Implemented")

@router.put("/{id}", response_model=ProblemResponse)
async def update_problem(
    id: uuid.UUID,
    payload: ProblemUpdate,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Placeholder response to verify routing setup
    raise HTTPException(status_code=501, detail="Not Implemented")

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_problem(
    id: uuid.UUID,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Placeholder response to verify routing setup
    raise HTTPException(status_code=501, detail="Not Implemented")
