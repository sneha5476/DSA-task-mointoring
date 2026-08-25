from pydantic import BaseModel, EmailStr
from datetime import datetime
from uuid import UUID

class ProfileBase(BaseModel):
    name: str
    email: EmailStr

class ProfileUpdate(BaseModel):
    name: str

class ProfileResponse(ProfileBase):
    id: UUID
    role: str
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }
