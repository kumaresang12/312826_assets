from datetime import date, datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    job_title: str = Field(..., max_length=150)
    manager_name: Optional[str] = Field(default=None, max_length=200)
    start_date: date
    work_location: Optional[str] = Field(default=None, max_length=200)
    role_package: Literal["standard_user", "developer", "manager", "executive", "contractor"]


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    department: Optional[str] = Field(default=None, max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=150)
    manager_name: Optional[str] = Field(default=None, max_length=200)
    start_date: Optional[date] = None
    work_location: Optional[str] = Field(default=None, max_length=200)
    role_package: Optional[Literal["standard_user", "developer", "manager", "executive", "contractor"]] = None
    onboarding_status: Optional[Literal["pending", "in_progress", "completed", "failed"]] = None


class EmployeeResponse(EmployeeBase):
    id: str
    employee_number: str = Field(..., max_length=20)
    onboarding_status: Literal["pending", "in_progress", "completed", "failed"]
    day1_readiness_score: Optional[int] = Field(default=None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Provisioning Task Schemas
class ProvisioningTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    system_type: Literal["okta", "azure_ad", "microsoft_365", "salesforce", "sap_erp", "vpn", "badge"]


class ProvisioningTaskCreate(ProvisioningTaskBase):
    priority: Optional[Literal["low", "medium", "high", "critical"]] = "medium"
    notes: Optional[str] = Field(default=None, max_length=1000)


class ProvisioningTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "in_progress", "completed", "failed", "retrying"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    error_message: Optional[str] = Field(default=None, max_length=2000)


class ProvisioningTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    system_type: Literal["okta", "azure_ad", "microsoft_365", "salesforce", "sap_erp", "vpn", "badge"]
    status: Literal["pending", "in_progress", "completed", "failed", "retrying"]
    priority: Literal["low", "medium", "high", "critical"]
    retry_count: int = Field(..., ge=0)
    max_retries: int = Field(..., ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)
    error_message: Optional[str] = Field(default=None, max_length=2000)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ProvisioningTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProvisioningTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Compliance Check Schemas
class ComplianceCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    check_type: Literal["background_check", "i9_verification", "drug_screen", "offer_letter", "budget_approval"]
    due_date: date


class ComplianceCheckCreate(ComplianceCheckBase):
    vendor_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComplianceCheckUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "passed", "failed", "expired"]] = None
    due_date: Optional[date] = None
    completed_date: Optional[date] = None
    vendor_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)
    verification_result: Optional[str] = Field(default=None, max_length=500)


class ComplianceCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    check_type: Literal["background_check", "i9_verification", "drug_screen", "offer_letter", "budget_approval"]
    status: Literal["pending", "passed", "failed", "expired"]
    due_date: date
    completed_date: Optional[date] = None
    vendor_name: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)
    verification_result: Optional[str] = Field(default=None, max_length=500)
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class ComplianceCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComplianceCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_employees_onboarding: int = Field(..., ge=0)
    pending_employees: int = Field(..., ge=0)
    in_progress_employees: int = Field(..., ge=0)
    completed_employees: int = Field(..., ge=0)
    failed_employees: int = Field(..., ge=0)
    day1_readiness_rate: float = Field(..., ge=0, le=100)
    pending_provisioning_tasks: int = Field(..., ge=0)
    failed_provisioning_tasks: int = Field(..., ge=0)
    overdue_compliance_checks: int = Field(..., ge=0)
    avg_provisioning_time_hours: float = Field(..., ge=0)