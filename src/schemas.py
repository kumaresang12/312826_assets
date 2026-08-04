from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Base schemas for expenses
class ExpenseBase(BaseModel):
    description: str = Field(max_length=255)
    amount: float = Field(gt=0)
    expense_date: date
    category: Literal["travel", "meals", "lodging", "office_supplies", "client_entertainment", "other"]
    merchant: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class ExpenseCreateRequest(ExpenseBase):
    pass

class ExpenseUpdateRequest(BaseModel):
    description: Optional[str] = Field(default=None, max_length=255)
    amount: Optional[float] = Field(default=None, gt=0)
    expense_date: Optional[date] = None
    category: Optional[Literal["travel", "meals", "lodging", "office_supplies", "client_entertainment", "other"]] = None
    merchant: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)

class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_number: str
    description: str
    amount: float
    expense_date: date
    category: str
    merchant: Optional[str] = None
    status: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Base schemas for approvals
class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_id: str
    expense: Optional[ExpenseResponse] = None
    approver_id: str
    approver_name: Optional[str] = None
    status: str
    comment: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime

class ApprovalActionRequest(BaseModel):
    comment: Optional[str] = Field(default=None, max_length=500)

class ApprovalRejectRequest(BaseModel):
    reason: str = Field(max_length=500)

# Project schemas
class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    status: str
    budget: Optional[float] = None
    spent: float
    created_at: datetime

# Dashboard schema
class CategoryBreakdown(BaseModel):
    category: str
    amount: float
    count: int

class DashboardResponse(BaseModel):
    total_expenses: float
    pending_amount: float
    approved_amount: float
    reimbursed_amount: float
    draft_count: int
    pending_approval_count: int
    recent_expenses: List[ExpenseResponse]
    category_breakdown: List[CategoryBreakdown]

# Report schemas
class CategoryTotal(BaseModel):
    category: str
    amount: float
    count: int

class StatusTotal(BaseModel):
    status: str
    amount: float
    count: int

class ReportResponse(BaseModel):
    expenses: List[ExpenseResponse]
    total_amount: float
    total_count: int
    category_totals: List[CategoryTotal]
    status_totals: List[StatusTotal]

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Pagination response wrappers
class ExpenseListResponse(BaseModel):
    expenses: List[ExpenseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class ApprovalListResponse(BaseModel):
    approvals: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int