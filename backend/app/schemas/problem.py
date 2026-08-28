from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional
from uuid import UUID

class ExampleBase(BaseModel):
    sample_input: str = Field(..., min_length=1)
    sample_output: str = Field(..., min_length=1)

class ExampleCreate(ExampleBase):
    pass

class ExampleResponse(ExampleBase):
    id: UUID
    display_order: int
    model_config = {"from_attributes": True}

class TestCaseBase(BaseModel):
    test_input: str = Field(..., min_length=1)
    expected_output: str = Field(..., min_length=1)
    is_visible: bool = False

class TestCaseCreate(TestCaseBase):
    pass

class TestCaseResponse(TestCaseBase):
    id: UUID
    display_order: int
    model_config = {"from_attributes": True}

class ProblemBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: str
    input_format: str = ""
    output_format: str = ""
    constraints: str = ""
    rules: str = ""
    difficulty: str = Field(..., pattern="^(EASY|MEDIUM|HARD)$")
    topic: Optional[str] = Field(None, max_length=100)
    time_limit: int = Field(1000, gt=0, le=600000)
    memory_limit: int = Field(256, gt=0, le=1048576)
    maximum_score: int = Field(5, gt=0, le=1000000)
    due_date: Optional[datetime] = None
    status: str = Field("PUBLISHED", pattern="^(DRAFT|PUBLISHED)$")

class ProblemCreate(ProblemBase):
    examples: List[ExampleCreate] = Field(default_factory=list)
    test_cases: List[TestCaseCreate] = Field(default_factory=list)

class ProblemUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    input_format: Optional[str] = None
    output_format: Optional[str] = None
    constraints: Optional[str] = None
    rules: Optional[str] = None
    difficulty: Optional[str] = Field(None, pattern="^(EASY|MEDIUM|HARD)$")
    topic: Optional[str] = Field(None, max_length=100)
    time_limit: Optional[int] = Field(None, gt=0, le=600000)
    memory_limit: Optional[int] = Field(None, gt=0, le=1048576)
    maximum_score: Optional[int] = Field(None, gt=0, le=1000000)
    due_date: Optional[datetime] = None
    status: Optional[str] = Field(None, pattern="^(DRAFT|PUBLISHED)$")
    examples: Optional[List[ExampleCreate]] = None
    test_cases: Optional[List[TestCaseCreate]] = None

class ProblemResponse(ProblemBase):
    id: UUID
    posted_at: datetime
    created_by: UUID
    created_at: datetime
    updated_at: datetime
    examples: List[ExampleResponse] = Field(default_factory=list)
    test_cases: List[TestCaseResponse] = Field(default_factory=list)

    model_config = {
        "from_attributes": True
    }
