from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime

# Base schemas
class TodoBase(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    category_id: Optional[str] = Field(default=None)

class CategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    color: Literal["blue", "green", "red", "yellow", "purple", "gray"] = "blue"

# Request schemas
class TodoCreateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    category_id: Optional[str] = None

class TodoUpdateRequest(BaseModel):
    text: Optional[str] = Field(default=None, min_length=1, max_length=500)
    completed: Optional[bool] = None
    category_id: Optional[str] = None

class CategoryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    color: Literal["blue", "green", "red", "yellow", "purple", "gray"] = "blue"

class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    color: Optional[Literal["blue", "green", "red", "yellow", "purple", "gray"]] = None

# Response schemas
class TodoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    text: str
    completed: bool
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    category_color: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str
    todo_count: int
    created_at: datetime
    updated_at: datetime

class StatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_todos: int
    completed_todos: int
    pending_todos: int
    completion_rate: float
    categories_with_counts: list[dict]

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None