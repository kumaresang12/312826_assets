from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Expense Category Schemas
class ExpenseCategoryCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    code: str
    description: Optional[str] = None
    daily_limit: Optional[float] = None
    per_item_limit: Optional[float] = None
    requires_receipt: bool = True
    is_active: bool = True


class ExpenseCategoryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = None
    description: Optional[str] = None
    daily_limit: Optional[float] = None
    per_item_limit: Optional[float] = None
    requires_receipt: Optional[bool] = None
    is_active: Optional[bool] = None


class ExpenseCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    daily_limit: Optional[float] = None
    per_item_limit: Optional[float] = None
    requires_receipt: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Expense Claim Schemas
class ExpenseClaimCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    description: str
    expense_date: date
    business_purpose: Optional[str] = None
    project_code: Optional[str] = None


class ExpenseClaimUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = None
    expense_date: Optional[date] = None
    business_purpose: Optional[str] = None
    project_code: Optional[str] = None


class ExpenseClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    employee_id: str
    employee_name: str
    description: str
    expense_date: date
    business_purpose: Optional[str] = None
    project_code: Optional[str] = None
    total_amount: float
    currency: str
    status: Literal["DRAFT", "SUBMITTED", "VALIDATING", "POLICY_REVIEW", "PENDING_APPROVAL", "APPROVED", "REJECTED", "PROCESSING", "PAID"]
    compliance_status: Optional[Literal["PENDING", "COMPLIANT", "EXCEPTION", "NON_COMPLIANT"]] = None
    line_count: int
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Expense Claim Line Schemas
class ExpenseClaimLineCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    expense_claim_id: str
    category_id: str
    description: str
    amount: float = Field(gt=0)
    expense_date: date
    merchant_name: Optional[str] = None
    receipt_url: Optional[str] = None
    vat_amount: Optional[float] = Field(default=None, ge=0)


class ExpenseClaimLineUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category_id: Optional[str] = None
    description: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    expense_date: Optional[date] = None
    merchant_name: Optional[str] = None
    receipt_url: Optional[str] = None
    vat_amount: Optional[float] = Field(default=None, ge=0)


class ExpenseClaimLineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_claim_id: str
    category_id: str
    category_name: str
    description: str
    amount: float
    expense_date: date
    merchant_name: Optional[str] = None
    receipt_url: Optional[str] = None
    vat_amount: Optional[float] = None
    validation_status: Literal["PENDING", "VALID", "INVALID", "REQUIRES_REVIEW"]
    validation_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Approval History Item
class ApprovalHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approver_name: str
    approval_level: int
    status: Literal["PENDING", "APPROVED", "REJECTED"]
    decision_date: Optional[datetime] = None
    comments: Optional[str] = None


# Expense Claim Detail Response
class ExpenseClaimDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    employee_id: str
    employee_name: str
    employee_email: str
    employee_department: str
    description: str
    expense_date: date
    business_purpose: Optional[str] = None
    project_code: Optional[str] = None
    total_amount: float
    currency: str
    status: Literal["DRAFT", "SUBMITTED", "VALIDATING", "POLICY_REVIEW", "PENDING_APPROVAL", "APPROVED", "REJECTED", "PROCESSING", "PAID"]
    compliance_status: Optional[Literal["PENDING", "COMPLIANT", "EXCEPTION", "NON_COMPLIANT"]] = None
    compliance_notes: Optional[str] = None
    line_items: List[ExpenseClaimLineResponse]
    approval_history: List[ApprovalHistoryItem]
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Approval Schemas
class ApprovalDecision(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    comments: str


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_claim_id: str
    claim_number: str
    claimant_name: str
    claim_description: str
    total_amount: float
    currency: str
    approver_id: str
    approver_name: str
    approval_level: int
    status: Literal["PENDING", "APPROVED", "REJECTED"]
    decision_date: Optional[datetime] = None
    comments: Optional[str] = None
    due_date: datetime
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class ApprovalDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    expense_claim_id: str
    claim_number: str
    claimant_name: str
    claimant_department: str
    claim_description: str
    business_purpose: Optional[str] = None
    total_amount: float
    currency: str
    expense_date: date
    line_items: List[ExpenseClaimLineResponse]
    compliance_status: Literal["PENDING", "COMPLIANT", "EXCEPTION", "NON_COMPLIANT"]
    compliance_notes: Optional[str] = None
    approver_id: str
    approver_name: str
    approval_level: int
    status: Literal["PENDING", "APPROVED", "REJECTED"]
    decision_date: Optional[datetime] = None
    comments: Optional[str] = None
    due_date: datetime
    is_overdue: bool
    previous_approvals: List[ApprovalHistoryItem]
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class StatusCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_claims: int
    pending_approval_count: int
    pending_approval_amount: float
    approved_this_month: int
    approved_amount_this_month: float
    rejected_this_month: int
    processing_count: int
    paid_this_month: int
    paid_amount_this_month: float
    claims_by_status: List[StatusCount]
    recent_claims: List[ExpenseClaimResponse]


class MyClaimsSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    draft_count: int
    submitted_count: int
    pending_approval_count: int
    approved_count: int
    rejected_count: int
    paid_count: int
    total_pending_amount: float
    total_paid_this_year: float
    recent_claims: List[ExpenseClaimResponse]


# Pagination Response Schemas
class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int


class ExpenseCategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExpenseCategoryResponse]
    total: int
    page: int
    page_size: int


class ExpenseClaimListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExpenseClaimResponse]
    total: int
    page: int
    page_size: int


class ExpenseClaimLineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExpenseClaimLineResponse]
    total: int
    page: int
    page_size: int


class ApprovalListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int