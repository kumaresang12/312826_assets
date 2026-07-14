from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class UserBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    learning_goals: Optional[str] = Field(None, max_length=500)
    preferences: Optional[dict[str, Any]] = Field(default_factory=dict)
    status: Literal["active", "inactive", "suspended"] = "active"

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    learning_goals: Optional[str] = Field(None, max_length=500)
    preferences: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class CourseBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    category: Literal["technology", "business", "design", "data", "marketing"]
    level: Literal["beginner", "intermediate", "advanced"]
    price: float = Field(..., ge=0)
    duration_hours: int = Field(..., gt=0)
    prerequisites: Optional[str] = Field(None, max_length=500)
    status: Literal["active", "draft", "archived"] = "draft"

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[Literal["technology", "business", "design", "data", "marketing"]] = None
    level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    price: Optional[float] = Field(None, ge=0)
    duration_hours: Optional[int] = Field(None, gt=0)
    prerequisites: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["active", "draft", "archived"]] = None

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrollment_count: int
    created_at: datetime
    updated_at: datetime

class EnrollmentBase(BaseModel):
    user_id: str
    course_id: str
    status: Literal["enrolled", "completed", "dropped", "in_progress"] = "enrolled"
    progress: int = Field(0, ge=0, le=100)

class EnrollmentCreate(BaseModel):
    user_id: str
    course_id: str

class EnrollmentUpdate(BaseModel):
    status: Optional[Literal["enrolled", "completed", "dropped", "in_progress"]] = None
    progress: Optional[int] = Field(None, ge=0, le=100)

class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    course: CourseResponse
    user: UserResponse

class WishlistItemCreate(BaseModel):
    user_id: str
    course_id: str

class WishlistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    added_at: datetime
    course: CourseResponse

class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["notification", "system", "course_update"]
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=1000)
    read: bool
    read_at: Optional[datetime] = None
    created_at: datetime