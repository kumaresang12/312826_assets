from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100) 
    email: str = Field(max_length=255)
    role: Literal['student', 'staff', 'admin']
    is_active: bool = True

class CreateUserRequest(UserBase):
    password: str = Field(min_length=6)

class UpdateUserRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal['student', 'staff', 'admin']] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Login schemas
class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Submission schemas
class SubmissionBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    program_interest: str = Field(max_length=200)
    enrollment_term: Literal['fall_2024', 'spring_2025', 'summer_2025', 'fall_2025']

class CreateSubmissionRequest(SubmissionBase):
    pass

class UpdateSubmissionRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    program_interest: Optional[str] = Field(None, max_length=200)
    enrollment_term: Optional[Literal['fall_2024', 'spring_2025', 'summer_2025', 'fall_2025']] = None
    status: Optional[Literal['submitted', 'reviewing', 'flagged', 'complete']] = None

class SubmissionResponse(SubmissionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['submitted', 'reviewing', 'flagged', 'complete']
    created_at: datetime
    updated_at: datetime

class SubmissionListResponse(BaseModel):
    items: List[SubmissionResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

class BatchUpdateRequest(BaseModel):
    submission_ids: List[str]
    status: Literal['submitted', 'reviewing', 'flagged', 'complete']

class BatchUpdateResponse(BaseModel):
    updated_count: int = Field(ge=0)

# Note schemas
class CreateNoteRequest(BaseModel):
    submission_id: str
    content: str = Field(max_length=2000)

class NoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    submission_id: str
    author_id: str
    author_name: str = Field(max_length=200)
    content: str = Field(max_length=2000)
    created_at: datetime