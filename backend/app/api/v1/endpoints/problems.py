import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.security import get_current_user, get_current_admin
from app.models.database import Problem, ProblemExample, ProblemTestCase, Profile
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
    query = select(Problem).options(selectinload(Problem.examples), selectinload(Problem.test_cases))
    if current_user.role != "ADMIN":
        query = query.where(Problem.status == "PUBLISHED")
    if difficulty:
        query = query.where(Problem.difficulty == difficulty)
    if topic:
        query = query.where(Problem.topic == topic)
    if search:
        query = query.where(Problem.title.ilike(f"%{search}%"))
    result = await db.execute(query.order_by(Problem.created_at.desc()))
    return result.scalars().unique().all()

@router.post("/", response_model=ProblemResponse, status_code=status.HTTP_201_CREATED)
async def create_problem(
    payload: ProblemCreate,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    problem = Problem(**payload.model_dump(exclude={"examples", "test_cases"}), created_by=admin.id)
    db.add(problem)
    await db.flush()
    for order, example in enumerate(payload.examples):
        db.add(ProblemExample(problem_id=problem.id, display_order=order, **example.model_dump()))
    for order, test_case in enumerate(payload.test_cases):
        db.add(ProblemTestCase(problem_id=problem.id, display_order=order, **test_case.model_dump()))
    await db.commit()
    result = await db.execute(select(Problem).options(selectinload(Problem.examples), selectinload(Problem.test_cases)).where(Problem.id == problem.id))
    return result.scalar_one()

@router.get("/{id}", response_model=ProblemResponse)
async def get_problem(
    id: uuid.UUID,
    current_user: Profile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Problem).options(selectinload(Problem.examples), selectinload(Problem.test_cases)).where(Problem.id == id))
    problem = result.scalar_one_or_none()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    return problem

@router.put("/{id}", response_model=ProblemResponse)
async def update_problem(
    id: uuid.UUID,
    payload: ProblemUpdate,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Problem).where(Problem.id == id))
    problem = result.scalar_one_or_none()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    values = payload.model_dump(exclude_unset=True, exclude={"examples", "test_cases"})
    for key, value in values.items():
        setattr(problem, key, value)
    if payload.examples is not None:
        await db.execute(delete(ProblemExample).where(ProblemExample.problem_id == id))
        for order, example in enumerate(payload.examples):
            db.add(ProblemExample(problem_id=id, display_order=order, **example.model_dump()))
    if payload.test_cases is not None:
        await db.execute(delete(ProblemTestCase).where(ProblemTestCase.problem_id == id))
        for order, test_case in enumerate(payload.test_cases):
            db.add(ProblemTestCase(problem_id=id, display_order=order, **test_case.model_dump()))
    await db.commit()
    result = await db.execute(select(Problem).options(selectinload(Problem.examples), selectinload(Problem.test_cases)).where(Problem.id == id))
    return result.scalar_one()

@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_problem(
    id: uuid.UUID,
    admin: Profile = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Problem).where(Problem.id == id))
    problem = result.scalar_one_or_none()
    if not problem:
        raise HTTPException(status_code=404, detail="Problem not found")
    await db.delete(problem)
    await db.commit()
