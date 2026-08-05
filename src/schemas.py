from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    role: Literal["employee", "manager", "finance_admin", "system_admin"]
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    created_at: datetime

# Receipt schemas
class ReceiptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    content_type: str
    url: str
    thumbnail_url: Optional[str] = None
    created_at: datetime

# Expense schemas
class ExpenseBase(BaseModel):
    category: Literal["travel", "meals", "supplies", "equipment", "training", "other"]
    amount: Decimal = Field(..., ge=0.01, le=99999.99)
    currency: str = Field(default="USD", min_length=3, max_length=3)
    date: date
    description: str = Field(..., max_length=500)

class ExpenseCreateRequest(ExpenseBase):
    receipt_ids: Optional[List[str]] = Field(default=[], max_items=3)

class ExpenseUpdateRequest(BaseModel):
    category: Optional[Literal["travel", "meals", "supplies", "equipment", "training", "other"]] = None
    amount: Optional[Decimal] = Field(None, ge=0.01, le=99999.99)
    currency: Optional[str] = Field(None, min_length=3, max_length=3)
    date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)
    receipt_ids: Optional[List[str]] = Field(None, max_items=3)

class ExpenseResponse(ExpenseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    reference_number: str
    status: Literal["draft", "submitted", "approved", "rejected", "needs_info"]
    receipts: List[ReceiptResponse] = []
    approval_comment: Optional[str] = None
    rejection_reason: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Summary schemas
class ExpenseSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_amount: Decimal
    total_count: int
    by_status: dict[str, dict[str, Any]]
    by_category: dict[str, dict[str, Any]]

# Request body schemas for actions
class ApprovalRequest(BaseModel):
    comment: Optional[str] = Field(None, max_length=500)

class RejectionRequest(BaseModel):
    reason: str = Field(..., max_length=500)
    comment: Optional[str] = Field(None, max_length=500)

# Pagination response schemas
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

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None