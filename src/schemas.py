from datetime import datetime
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    applicant_first_name: str = Field(..., max_length=100)
    applicant_last_name: str = Field(..., max_length=100)
    applicant_email: str = Field(..., max_length=255)
    applicant_phone: str = Field(..., max_length=20)
    loan_amount: float = Field(..., ge=10000, le=5000000)
    property_value: float = Field(..., ge=10000)
    property_address: str = Field(..., max_length=500)
    loan_purpose: Literal["purchase", "refinance", "cash_out_refinance"]


class ApplicationCreate(ApplicationBase):
    applicant_ssn_last_four: Optional[str] = Field(None, min_length=4, max_length=4)
    monthly_income: Optional[float] = Field(None, ge=0)
    monthly_debt: Optional[float] = Field(None, ge=0)
    employment_status: Optional[Literal["employed", "self_employed", "retired", "unemployed"]] = None


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    applicant_phone: Optional[str] = Field(None, max_length=20)
    loan_amount: Optional[float] = Field(None, ge=10000, le=5000000)
    property_value: Optional[float] = Field(None, ge=10000)
    property_address: Optional[str] = Field(None, max_length=500)
    monthly_income: Optional[float] = Field(None, ge=0)
    monthly_debt: Optional[float] = Field(None, ge=0)
    credit_score: Optional[int] = Field(None, ge=300, le=850)
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    applicant_first_name: str
    applicant_last_name: str
    applicant_email: str
    applicant_phone: str
    loan_amount: float
    property_value: float
    property_address: str
    loan_purpose: Literal["purchase", "refinance", "cash_out_refinance"]
    monthly_income: Optional[float] = None
    monthly_debt: Optional[float] = None
    dti_ratio: Optional[float] = None
    ltv_ratio: Optional[float] = None
    credit_score: Optional[int] = None
    employment_status: Optional[Literal["employed", "self_employed", "retired", "unemployed"]] = None
    status: Literal["draft", "submitted", "documents_pending", "under_review", "approved", "conditionally_approved", "denied", "committee_review"]
    decision_type: Optional[Literal["auto_approved", "conditional", "manual_underwriting", "committee_required"]] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int


class DecisionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal["approved", "conditionally_approved", "denied", "escalate_to_committee"]
    reason: str = Field(..., max_length=2000)
    conditions: Optional[str] = Field(None, max_length=2000)


# Document Schemas
class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    document_type: Literal["bank_statement", "pay_stub", "tax_return", "id_document", "property_appraisal", "other"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=1000)


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    validation_status: Optional[Literal["pending", "processing", "validated", "failed", "requires_review"]] = None
    ocr_confidence_score: Optional[float] = Field(None, ge=0, le=100)
    extracted_data: Optional[dict[str, Any]] = None
    validation_notes: Optional[str] = Field(None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["bank_statement", "pay_stub", "tax_return", "id_document", "property_appraisal", "other"]
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    validation_status: Literal["pending", "processing", "validated", "failed", "requires_review"]
    ocr_confidence_score: Optional[float] = None
    extracted_data: Optional[dict[str, Any]] = None
    validation_notes: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    task_type: Literal["document_validation", "credit_review", "dti_calculation", "compliance_check", "committee_review"]
    assigned_role: Literal["operations", "underwriter", "risk_reviewer", "compliance", "committee"]
    assigned_to: Optional[str] = None
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_to: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "escalated"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=2000)


class TaskCompletion(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    outcome: str = Field(..., max_length=500)
    notes: Optional[str] = Field(None, max_length=2000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    task_type: Literal["document_validation", "credit_review", "dti_calculation", "compliance_check", "committee_review"]
    assigned_role: Literal["operations", "underwriter", "risk_reviewer", "compliance", "committee"]
    assigned_to: Optional[str] = None
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "escalated"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[datetime] = None
    outcome: Optional[str] = None
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    pending_review: int
    approved_this_month: int
    denied_this_month: int
    documents_pending_validation: int
    tasks_overdue: int
    average_dti_ratio: Optional[float] = None
    total_loan_value_pending: float