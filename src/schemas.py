from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["Employee", "Manager", "Admin"]
    manager_id: Optional[str] = None
    is_active: bool = True


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["Employee", "Manager", "Admin"]
    manager_id: Optional[str] = None


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["Employee", "Manager", "Admin"]] = None
    manager_id: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    role: Literal["Employee", "Manager", "Admin"]
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 1800
    user: UserResponse


class CategoryBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class CategoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class CategoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    is_active: bool
    expense_count: int
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CategoryAnalyticsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category_id: str
    category_name: str
    total_expenses: int
    total_amount: float
    approved_count: int
    rejected_count: int
    pending_count: int
    average_amount: float


class ExpenseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    expense_date: date
    category_id: str
    amount: float = Field(..., ge=0.01, le=999999.99)
    description: str = Field(..., max_length=500)
    business_purpose: str = Field(..., max_length=1000)
    receipt_url: Optional[str] = Field(default=None, max_length=500)
    receipt_filename: Optional[str] = Field(default=None, max_length=255)


class ExpenseCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    expense_date: date
    category_id: str
    amount: float = Field(..., ge=0.01, le=999999.99)
    description: str = Field(..., max_length=500)
    business_purpose: str = Field(..., max_length=1000)
    receipt_url: Optional[str] = Field(default=None, max_length=500)
    receipt_filename: Optional[str] = Field(default=None, max_length=255)
    is_draft: bool = False


class ExpenseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    expense_date: Optional[date] = None
    category_id: Optional[str] = None
    amount: Optional[float] = Field(default=None, ge=0.01, le=999999.99)
    description: Optional[str] = Field(default=None, max_length=500)
    business_purpose: Optional[str] = Field(default=None, max_length=1000)
    receipt_url: Optional[str] = Field(default=None, max_length=500)
    receipt_filename: Optional[str] = Field(default=None, max_length=255)


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_number: str
    expense_date: date
    category_id: str
    category_name: str
    amount: float
    description: str
    business_purpose: str
    receipt_url: Optional[str] = None
    receipt_filename: Optional[str] = None
    status: Literal["Draft", "Pending Approval", "Approved", "Rejected", "Paid"]
    submitter_id: str
    submitter_name: str
    reviewer_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_comment: Optional[str] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExpenseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExpenseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    comment: Optional[str] = Field(default=None, max_length=500)


class RejectionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rejection_reason: str = Field(..., max_length=500)


class PresignedUrlRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    filename: str = Field(..., max_length=255)
    content_type: Literal["application/pdf", "image/jpeg", "image/png"]


class PresignedUrlResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    upload_url: str
    file_key: str
    expires_in: int