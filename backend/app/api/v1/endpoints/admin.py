import uuid
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_admin
from app.models.database import Profile
from app.schemas.profile import ProfileResponse
from app.schemas.task import TaskResponse

router = APIRouter()

@router.get("/stats", response_model=Dict[str, Any])
async def get_dashboard_stats(
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Aggregates overall database statistics for the admin monitor
    return {
        "total_users": 0,
        "total_problems": 0,
        "assigned_tasks": 0,
        "unassigned_tasks": 0,
        "not_started_tasks": 0,
        "ongoing_tasks": 0,
        "completed_tasks": 0
    }

@router.get("/users", response_model=List[ProfileResponse])
async def list_users(
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Fetch list of registered users
    return []

@router.get("/users/{user_id}/progress", response_model=List[TaskResponse])
async def get_user_progress_details(
    user_id: uuid.UUID,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Retrieve user's assignments for monitoring
    return []

@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user_profile(
    user_id: uuid.UUID,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Remove user and associated data
    raise HTTPException(status_code=501, detail="Not Implemented")
