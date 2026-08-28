from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, Field

SUPPORTED_LANGUAGES = ("Python", "Java", "C++", "JavaScript")


class CodeRunRequest(BaseModel):
    source_code: str = Field(..., min_length=1, max_length=100000)
    language: str
    custom_input: str = Field(default="", max_length=100000)


class CodeSaveRequest(BaseModel):
    problem_id: UUID
    source_code: str = Field(..., min_length=1, max_length=100000)
    language: str
    saved_code_id: Optional[UUID] = None


class CodeSubmitRequest(BaseModel):
    source_code: str = Field(..., min_length=1, max_length=100000)
    language: str


class SavedCodeResponse(BaseModel):
    id: UUID
    problem_id: UUID
    language: str
    source_code: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RunCodeResponse(BaseModel):
    status: str
    stdout: str = ""
    stderr: str = ""
    compiler_error: str = ""
    runtime_error: str = ""


class TestResult(BaseModel):
    test_number: int
    is_visible: bool = True
    passed: bool
    status: str = "Passed"  # Passed, Failed, Time Limit Exceeded, Memory Limit Exceeded, Compilation Error, Runtime Error, Wrong Answer
    time_ms: int = 0
    memory_mb: int = 0
    stdout: Optional[str] = None
    stderr: Optional[str] = None


class SubmitResponse(BaseModel):
    status: str  # Accepted, Failed, Time Limit Exceeded, Memory Limit Exceeded, Compilation Error, Runtime Error
    passed_tests: int
    total_tests: int
    constraints_passed: bool
    time_ms: int
    time_limit_ms: int
    memory_mb: int
    memory_limit_mb: int
    score: int
    maximum_score: int
    results: List[TestResult]
    error_message: Optional[str] = None