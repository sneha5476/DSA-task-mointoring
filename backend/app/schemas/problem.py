from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from uuid import UUID

class ProblemBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: str
    difficulty: str = Field(..., pattern="^(EASY|MEDIUM|HARD)$")
    topic: str = Field(..., max_length=100)
    due_date: Optional[datetime] = None
    status: str = Field("PUBLISHED", pattern="^(DRAFT|PUBLISHED)$")

class ProblemCreate(ProblemBase):
    pass

class ProblemUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    difficulty: Optional[str] = Field(None, pattern="^(EASY|MEDIUM|HARD)$")
    topic: Optional[str] = Field(None, max_length=100)
    due_date: Optional[datetime] = None
    status: Optional[str] = Field(None, pattern="^(DRAFT|PUBLISHED)$")

class ProblemResponse(ProblemBase):
    id: UUID
    posted_at: datetime
    created_by: UUID
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }
