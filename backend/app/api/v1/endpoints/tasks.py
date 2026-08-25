import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user, get_current_admin, get_user_task
from app.models.database import Profile, TaskAssignment
from app.schemas.task import TaskClaim, TaskProgressUpdate, TaskResponse

router = APIRouter()

@router.get("/my-tasks", response_model=List[TaskResponse])
async def list_my_tasks(
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch tasks belonging strictly to the logged-in user
    return []

@router.post("/claim", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def claim_problem(
    payload: TaskClaim,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Enforce: Users cannot assign the same problem twice
    raise HTTPException(status_code=501, detail="Not Implemented")

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task_details(
    task: TaskAssignment = Depends(get_user_task)
):
    # Resolves and validates user ownership or admin credentials in dependency
    return task

@router.put("/{task_id}/progress", response_model=TaskResponse)
async def update_task_progress(
    payload: TaskProgressUpdate,
    task: TaskAssignment = Depends(get_user_task),
    db: AsyncSession = Depends(get_db)
):
    # Safe progress modification of one's own tasks
    raise HTTPException(status_code=501, detail="Not Implemented")

@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task_assignment(
    task_id: uuid.UUID,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    # Admin only deletion
    raise HTTPException(status_code=501, detail="Not Implemented")
