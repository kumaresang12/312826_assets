from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Worker Schemas
class WorkerBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    worker_type: Literal["FTE", "Contractor", "Temporary", "Intern"]
    start_date: date
    manager_name: str = Field(..., max_length=200)
    manager_email: str = Field(..., max_length=255)
    department: Optional[str] = Field(default=None, max_length=100)


class WorkerCreate(WorkerBase):
    pass


class WorkerUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    worker_type: Optional[Literal["FTE", "Contractor", "Temporary", "Intern"]] = None
    start_date: Optional[date] = None
    manager_name: Optional[str] = Field(default=None, max_length=200)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["Not Started", "In Progress", "At Risk", "Blocked", "Complete"]] = None


class WorkerResponse(WorkerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["Not Started", "In Progress", "At Risk", "Blocked", "Complete"]
    progress_percent: int
    created_at: datetime
    updated_at: datetime


class WorkerListResponse(BaseModel):
    items: List[WorkerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class WorkerProgress(BaseModel):
    worker_id: str
    worker_name: str
    overall_progress_percent: int
    documents_total: int
    documents_completed: int
    equipment_total: int
    equipment_delivered: int
    orientation_total: int
    orientation_completed: int
    status: Literal["Not Started", "In Progress", "At Risk", "Blocked", "Complete"]


# Document Schemas
class DocumentBase(BaseModel):
    worker_id: str
    document_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    due_date: date
    expiry_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentCreate(BaseModel):
    worker_id: str
    document_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    due_date: date
    expiry_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentUpdate(BaseModel):
    document_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    due_date: Optional[date] = None
    expiry_date: Optional[date] = None
    status: Optional[Literal["Pending", "Uploaded", "Verified", "Rejected", "Expired"]] = None
    file_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    worker_id: str
    worker_name: str
    document_name: str
    description: Optional[str] = None
    due_date: date
    expiry_date: Optional[date] = None
    status: Literal["Pending", "Uploaded", "Verified", "Rejected", "Expired"]
    file_url: Optional[str] = None
    is_overdue: bool
    is_expiring_soon: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Equipment Request Schemas
class EquipmentRequestBase(BaseModel):
    worker_id: str
    item_name: str = Field(..., max_length=200)
    item_description: Optional[str] = Field(default=None, max_length=500)
    requested_date: date
    notes: Optional[str] = Field(default=None, max_length=1000)


class EquipmentRequestCreate(BaseModel):
    worker_id: str
    item_name: str = Field(..., max_length=200)
    item_description: Optional[str] = Field(default=None, max_length=500)
    requested_date: date
    notes: Optional[str] = Field(default=None, max_length=1000)


class EquipmentRequestUpdate(BaseModel):
    item_name: Optional[str] = Field(default=None, max_length=200)
    item_description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["Pending", "Ordered", "Shipped", "Delivered", "Cancelled"]] = None
    ordered_date: Optional[date] = None
    shipped_date: Optional[date] = None
    delivered_date: Optional[date] = None
    tracking_number: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class EquipmentRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    worker_id: str
    worker_name: str
    item_name: str
    item_description: Optional[str] = None
    status: Literal["Pending", "Ordered", "Shipped", "Delivered", "Cancelled"]
    requested_date: date
    ordered_date: Optional[date] = None
    shipped_date: Optional[date] = None
    delivered_date: Optional[date] = None
    tracking_number: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EquipmentRequestListResponse(BaseModel):
    items: List[EquipmentRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Orientation Task Schemas
class OrientationTaskBase(BaseModel):
    worker_id: str
    task_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    scheduled_date: date
    scheduled_time: str = Field(..., max_length=10)
    location: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrientationTaskCreate(BaseModel):
    worker_id: str
    task_name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    scheduled_date: date
    scheduled_time: str = Field(..., max_length=10)
    location: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrientationTaskUpdate(BaseModel):
    task_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    scheduled_date: Optional[date] = None
    scheduled_time: Optional[str] = Field(default=None, max_length=10)
    location: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["Scheduled", "Completed", "Missed", "Cancelled"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class OrientationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    worker_id: str
    worker_name: str
    task_name: str
    description: Optional[str] = None
    scheduled_date: date
    scheduled_time: str
    location: Optional[str] = None
    status: Literal["Scheduled", "Completed", "Missed", "Cancelled"]
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OrientationTaskListResponse(BaseModel):
    items: List[OrientationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_workers: int
    workers_not_started: int
    workers_in_progress: int
    workers_at_risk: int
    workers_blocked: int
    workers_complete: int
    documents_pending: int
    documents_overdue: int
    documents_expiring_soon: int
    equipment_pending: int
    orientation_scheduled: int


class Alert(BaseModel):
    id: str
    alert_type: Literal["document_overdue", "document_expiring", "equipment_delayed", "orientation_missed"]
    severity: Literal["low", "medium", "high"]
    worker_id: str
    worker_name: str
    message: str
    related_item_id: str
    related_item_name: str
    created_at: datetime


class AlertListResponse(BaseModel):
    items: List[Alert]
    total: int
    page: int
    page_size: int
    total_pages: int