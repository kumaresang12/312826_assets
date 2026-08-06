from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    department: str = Field(..., max_length=100)
    manager_id: Optional[str] = None
    is_approver: bool = False
    is_finance: bool = False
    is_active: bool = True


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    email: Optional[str] = Field(default=None, max_length=255)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    manager_id: Optional[str] = None
    is_approver: Optional[bool] = None
    is_finance: Optional[bool] = None
    is_active: Optional[bool] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    department: str
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    is_approver: bool
    is_finance: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Project Schemas
class ProjectBase(BaseModel):
    code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    client_name: Optional[str] = Field(default=None, max_length=200)
    primary_approver_id: str
    backup_approver_id: Optional[str] = None
    budget: Optional[float] = Field(default=None, ge=0)
    is_active: bool = True


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    client_name: Optional[str] = Field(default=None, max_length=200)
    primary_approver_id: Optional[str] = None
    backup_approver_id: Optional[str] = None
    budget: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    client_name: Optional[str] = None
    primary_approver_id: str
    primary_approver_name: str
    backup_approver_id: Optional[str] = None
    backup_approver_name: Optional[str] = None
    budget: Optional[float] = None
    total_expenses: float
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Policy Rule Schemas
CategoryEnum = Literal["meals", "travel", "mileage", "lodging", "supplies", "other", "all"]
RuleTypeEnum = Literal["amount_threshold", "receipt_required", "age_limit", "justification_required"]
ActionEnum = Literal["require_approval", "auto_reject", "require_justification", "flag_warning"]


class PolicyRuleBase(BaseModel):
    code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    category: CategoryEnum
    rule_type: RuleTypeEnum
    threshold_value: float
    action: ActionEnum
    priority: int = Field(default=50, ge=1, le=100)
    is_active: bool = True


class PolicyRuleCreate(PolicyRuleBase):
    pass


class PolicyRuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    category: Optional[CategoryEnum] = None
    rule_type: Optional[RuleTypeEnum] = None
    threshold_value: Optional[float] = None
    action: Optional[ActionEnum] = None
    priority: Optional[int] = Field(default=None, ge=1, le=100)
    is_active: Optional[bool] = None


class PolicyRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    category: CategoryEnum
    rule_type: RuleTypeEnum
    threshold_value: float
    action: ActionEnum
    priority: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Claim Schemas
ExpenseCategoryEnum = Literal["meals", "travel", "mileage", "lodging", "supplies", "other"]
ClaimStatusEnum = Literal["draft", "submitted", "under_review", "approved", "processing", "reimbursed", "rejected"]
PaymentMethodEnum = Literal["direct_deposit", "check", "payroll"]


class ClaimCreate(BaseModel):
    employee_id: str
    project_id: Optional[str] = None
    amount: float = Field(..., gt=0, le=99999.99)
    category: ExpenseCategoryEnum
    description: Optional[str] = Field(default=None, max_length=500)
    expense_date: date
    receipt_url: Optional[str] = Field(default=None, max_length=500)
    mileage_miles: Optional[int] = Field(default=None, ge=1)
    justification: Optional[str] = Field(default=None, max_length=1000)


class ClaimUpdate(BaseModel):
    project_id: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0, le=99999.99)
    category: Optional[ExpenseCategoryEnum] = None
    description: Optional[str] = Field(default=None, max_length=500)
    expense_date: Optional[date] = None
    receipt_url: Optional[str] = Field(default=None, max_length=500)
    mileage_miles: Optional[int] = Field(default=None, ge=1)
    justification: Optional[str] = Field(default=None, max_length=1000)


class ClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_number: str
    employee_id: str
    employee_name: str
    project_id: Optional[str] = None
    project_code: Optional[str] = None
    project_name: Optional[str] = None
    amount: float
    category: ExpenseCategoryEnum
    description: Optional[str] = None
    expense_date: date
    receipt_url: Optional[str] = None
    mileage_miles: Optional[int] = None
    justification: Optional[str] = None
    status: ClaimStatusEnum
    policy_violations: List[str]
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None
    approval_comments: Optional[str] = None
    rejection_reason: Optional[str] = None
    payment_method: Optional[str] = None
    payment_reference: Optional[str] = None
    reimbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Audit Entry Schemas
class AuditEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    claim_id: str
    action: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    performed_by_id: str
    performed_by_name: str
    details: Optional[str] = None
    created_at: datetime


# Request bodies for workflow actions
class ApproveClaimRequest(BaseModel):
    comments: Optional[str] = Field(default=None, max_length=500)


class RejectClaimRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=500)


class ReimburseClaimRequest(BaseModel):
    payment_method: PaymentMethodEnum
    payment_reference: str = Field(..., max_length=100)


# Paginated responses
class PaginatedClaimsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClaimResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedProjectsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPolicyRulesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PolicyRuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEmployeesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AuditTrailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditEntryResponse]