from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["admin", "instructor", "student"]

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["admin", "instructor", "student"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Course Schemas
class CourseBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = None
    instructor_id: str
    status: Literal["draft", "published", "archived"] = "draft"
    duration_hours: Optional[int] = Field(None, ge=1)
    price: Optional[float] = Field(None, ge=0)

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    instructor_id: Optional[str] = None
    status: Optional[Literal["draft", "published", "archived"]] = None
    duration_hours: Optional[int] = Field(None, ge=1)
    price: Optional[float] = Field(None, ge=0)

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    instructor_name: str
    module_count: int
    lesson_count: int
    created_at: datetime
    updated_at: datetime

# Module Schemas
class ModuleBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = None
    course_id: str
    order_index: int = Field(0, ge=0)

class ModuleCreate(ModuleBase):
    pass

class ModuleUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    course_id: Optional[str] = None
    order_index: Optional[int] = Field(None, ge=0)

class ModuleResponse(ModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_title: str
    lesson_count: int
    created_at: datetime
    updated_at: datetime

# Lesson Schemas
class LessonBase(BaseModel):
    title: str = Field(max_length=200)
    content: Optional[str] = None
    module_id: str
    order_index: int = Field(0, ge=0)
    duration_minutes: Optional[int] = Field(None, ge=1)

class LessonCreate(LessonBase):
    pass

class LessonUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    content: Optional[str] = None
    module_id: Optional[str] = None
    order_index: Optional[int] = Field(None, ge=0)
    duration_minutes: Optional[int] = Field(None, ge=1)

class LessonResponse(LessonBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_title: str
    course_title: str
    created_at: datetime
    updated_at: datetime