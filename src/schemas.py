from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["admin", "manager", "user"] = "user"

class UserRegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    two_factor_enabled: bool = False
    created_at: datetime
    updated_at: datetime

# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str
    totp_code: Optional[str] = Field(None, min_length=6, max_length=6)

class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse
    expires_in: int

class TwoFactorSetupResponse(BaseModel):
    secret: str
    qr_code_url: str
    backup_codes: List[str]

class TwoFactorVerifyRequest(BaseModel):
    totp_code: str = Field(..., min_length=6, max_length=6)

# Expense schemas
class ExpenseBase(BaseModel):
    amount: float = Field(..., gt=0)
    category: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    date: date
    merchant: Optional[str] = Field(None, max_length=255)

class ExpenseCreateRequest(ExpenseBase):
    workspace_id: Optional[str] = None

class ExpenseUpdateRequest(BaseModel):
    amount: Optional[float] = Field(None, gt=0)
    category: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    date: Optional[date] = None
    merchant: Optional[str] = Field(None, max_length=255)

class ExpenseResponse(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    workspace_id: str
    receipt_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ExpenseListResponse(BaseModel):
    items: List[ExpenseResponse]
    total: int
    page: int
    page_size: int
    pages: int

# Receipt schemas
class ReceiptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    content_type: str
    s3_url: str
    ocr_status: Literal["pending", "processing", "completed", "failed"] = "pending"
    ocr_data: Optional[dict[str, Any]] = None
    expense_id: Optional[str] = None
    user_id: str
    created_at: datetime
    updated_at: datetime

class OcrResponse(BaseModel):
    status: Literal["processing", "completed", "failed"]
    extracted_data: Optional[dict[str, Any]] = None

# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=255)
    color: Optional[str] = Field(None, max_length=7)
    icon: Optional[str] = Field(None, max_length=50)

class CategoryCreateRequest(CategoryBase):
    pass

class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=255)
    color: Optional[str] = Field(None, max_length=7)
    icon: Optional[str] = Field(None, max_length=50)

class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class CategoryListResponse(BaseModel):
    items: List[CategoryResponse]

# Workspace schemas
class WorkspaceBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=500)

class WorkspaceCreateRequest(WorkspaceBase):
    pass

class WorkspaceResponse(WorkspaceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    owner_id: str
    created_at: datetime
    updated_at: datetime

class WorkspaceListResponse(BaseModel):
    items: List[WorkspaceResponse]

# Workspace Member schemas
class WorkspaceMemberCreateRequest(BaseModel):
    email: str
    role: Literal["admin", "manager", "user"]

class WorkspaceMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    workspace_id: str
    role: Literal["admin", "manager", "user"]
    user: UserResponse
    created_at: datetime
    updated_at: datetime

class WorkspaceMemberListResponse(BaseModel):
    items: List[WorkspaceMemberResponse]