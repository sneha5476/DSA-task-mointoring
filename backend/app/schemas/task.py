from pydantic import BaseModel, Field, model_validator
from datetime import datetime
from typing import Optional
from uuid import UUID

class TaskClaim(BaseModel):
    problem_id: UUID

class TaskProgressUpdate(BaseModel):
    progress: int = Field(..., ge=0, le=100)
    linkedin_url: Optional[str] = None
    status: Optional[str] = Field(None, pattern="^(UNCOMPLETED|ONGOING|COMPLETED)$")

    @model_validator(mode="after")
    def validate_completion_requirements(self):
        is_completed_status = self.status == "COMPLETED"
        is_completed_progress = self.progress == 100

        if is_completed_status or is_completed_progress:
            # Synchronize status and progress on completion
            self.progress = 100
            self.status = "COMPLETED"
            if not self.linkedin_url:
                raise ValueError("LinkedIn URL is required when progress is 100% or status is COMPLETED.")
            if not (self.linkedin_url.startswith("http://") or self.linkedin_url.startswith("https://")):
                raise ValueError("LinkedIn URL must be a valid URL starting with http:// or https://")
        elif self.status is None or self.status == "UNCOMPLETED":
            if self.progress > 0:
                self.status = "ONGOING"
            else:
                self.status = "UNCOMPLETED"
        
        return self

class TaskResponse(BaseModel):
    id: UUID
    problem_id: UUID
    user_id: UUID
    status: str
    progress: int
    assigned_at: datetime
    viewed_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    linkedin_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }
