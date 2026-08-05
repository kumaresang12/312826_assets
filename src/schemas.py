from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# User schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["employee", "manager", "finance_admin", "system_admin"]
    department: str = Field(..., max_length=100)
    manager_id: Optional[str] = None
    active: bool = True

class UserRequest(UserBase):
    pass

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    manager_name: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Expense schemas
class ExpenseBase(BaseModel):
    category: Literal["travel", "meals", "supplies", "equipment", "training", "other"]
    amount: Decimal = Field(..., ge=0.01, le=99999.99)
    date: date
    description: str = Field(..., min_length=1, max_length=500)
    business_purpose: Optional[str] = Field(None, max_length=1000)

class ExpenseRequest(ExpenseBase):
    pass

class ReceiptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    mime_type: str
    url: str
    thumbnail_url: Optional[str] = None
    expense_id: str
    created_at: datetime

class ExpenseResponse(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_number: str
    status: Literal["draft", "pending", "approved", "rejected"]
    employee_id: str
    employee_name: str
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    approval_comment: Optional[str] = None
    rejection_reason: Optional[str] = None
    receipts: List[ReceiptResponse] = []
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Receipt schemas
class ReceiptRequest(BaseModel):
    expense_id: Optional[str] = None

# Approval/Rejection schemas
class ApprovalRequest(BaseModel):
    comment: Optional[str] = Field(None, max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(..., min_length=10, max_length=500)
    comment: Optional[str] = Field(None, max_length=500)

# Error schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Dashboard/Stats schemas
class CategoryStats(BaseModel):
    category: str
    amount: Decimal
    count: int

class EmployeeStats(BaseModel):
    employee_name: str
    amount: Decimal
    count: int

class DashboardStats(BaseModel):
    total_expenses: Decimal
    pending_count: int
    approved_count: int
    rejected_count: int
    expenses_by_category: List[CategoryStats]
    expenses_by_employee: List[EmployeeStats]

# Pagination schemas
class ExpenseListResponse(BaseModel):
    expenses: List[ExpenseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class UserListResponse(BaseModel):
    users: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int