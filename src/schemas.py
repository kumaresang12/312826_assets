from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)

class UserRegister(UserBase):
    password: str = Field(..., min_length=8, max_length=128)

class UserLogin(BaseModel):
    email: str
    password: str

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int = 900
    user: UserResponse

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    color: str
    is_default: bool
    created_at: datetime
    updated_at: datetime

class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    usage_count: int = 0

class ExpenseBase(BaseModel):
    amount: Decimal = Field(..., gt=0, le=999999.99, decimal_places=2)
    description: str = Field(..., min_length=1, max_length=255)
    date: date
    category_id: str
    receipt_url: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    tags: Optional[List[str]] = Field(default=[], max_items=10)
    
    @field_validator('tags')
    @classmethod
    def validate_tags(cls, v):
        if v is None:
            return []
        for tag in v:
            if len(tag) < 2 or len(tag) > 30:
                raise ValueError('Each tag must be between 2 and 30 characters')
        return v

class ExpenseUpdate(BaseModel):
    amount: Optional[Decimal] = Field(None, gt=0, le=999999.99, decimal_places=2)
    description: Optional[str] = Field(None, min_length=1, max_length=255)
    date: Optional[date] = None
    category_id: Optional[str] = None
    tags: Optional[List[str]] = Field(None, max_items=10)
    receipt_url: Optional[str] = None
    
    @field_validator('tags')
    @classmethod
    def validate_tags(cls, v):
        if v is None:
            return None
        for tag in v:
            if len(tag) < 2 or len(tag) > 30:
                raise ValueError('Each tag must be between 2 and 30 characters')
        return v

class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    amount: Decimal
    description: str
    date: date
    category: CategoryResponse
    tags: List[TagResponse]
    receipt_url: Optional[str] = None
    user_id: str
    created_at: datetime
    updated_at: datetime

class ExpenseListResponse(BaseModel):
    items: List[ExpenseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class BudgetBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    amount: Decimal = Field(..., gt=0, decimal_places=2)
    period: Literal["weekly", "monthly", "yearly"]
    category_ids: List[str] = Field(..., min_items=1)
    alert_threshold: Decimal = Field(default=Decimal("0.8"), ge=0, le=1)

class BudgetCreate(BudgetBase):
    pass

class BudgetUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    period: Optional[Literal["weekly", "monthly", "yearly"]] = None
    category_ids: Optional[List[str]] = Field(None, min_items=1)
    alert_threshold: Optional[Decimal] = Field(None, ge=0, le=1)

class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    amount: Decimal
    period: str
    categories: List[CategoryResponse]
    alert_threshold: Decimal
    spent_amount: Decimal
    remaining_amount: Decimal
    is_exceeded: bool
    created_at: datetime
    updated_at: datetime

class ExpenseSummaryResponse(BaseModel):
    total_expenses: Decimal
    expense_count: int
    average_expense: Decimal
    period_start: date
    period_end: date

class CategoryBreakdownItem(BaseModel):
    category: CategoryResponse
    total_amount: Decimal
    expense_count: int
    percentage: float

class CategoryBreakdownResponse(BaseModel):
    breakdown: List[CategoryBreakdownItem]
    period_start: date
    period_end: date