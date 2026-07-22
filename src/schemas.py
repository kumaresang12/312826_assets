from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserRegistrationRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if '@' not in v or '.' not in v.split('@')[1]:
            raise ValueError('Invalid email format')
        return v.lower()

class LoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    email: str
    created_at: datetime
    updated_at: datetime

# Category Schemas
class CategoryCreateRequest(BaseModel):
    name: str = Field(..., max_length=50)
    color: str = Field(..., pattern=r'^#[0-9A-Fa-f]{6}$')
    icon: str = Field(..., max_length=50)

class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = Field(None, pattern=r'^#[0-9A-Fa-f]{6}$')
    icon: Optional[str] = Field(None, max_length=50)

class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    color: str
    icon: str
    is_default: bool
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class CategoryListResponse(BaseModel):
    data: List[CategoryResponse]

# Expense Schemas
class ExpenseCreateRequest(BaseModel):
    category_id: str
    amount: Decimal = Field(..., gt=0, le=999999.99)
    date: date
    description: str = Field(..., max_length=500)

class ExpenseUpdateRequest(BaseModel):
    category_id: Optional[str] = None
    amount: Optional[Decimal] = Field(None, gt=0, le=999999.99)
    date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)

class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    user_id: str
    category_id: str
    category_name: str
    category_color: str
    amount: Decimal
    date: date
    description: str
    created_at: datetime
    updated_at: datetime

class PaginationInfo(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int

class ExpenseListResponse(BaseModel):
    data: List[ExpenseResponse]
    pagination: PaginationInfo

# Dashboard Schemas
class CategorySummary(BaseModel):
    category_name: str
    category_color: str
    total_amount: Decimal
    expense_count: int

class DashboardSummaryResponse(BaseModel):
    total_spent: Decimal
    expense_count: int
    top_categories: List[CategorySummary]
    recent_expenses: List[ExpenseResponse]