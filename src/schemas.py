from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# WorkOrder Schemas
class WorkOrderBase(BaseModel):
    wo_number: str = Field(max_length=20)
    product_code: str = Field(max_length=50)
    product_name: str = Field(max_length=100)
    quantity: int = Field(ge=1)
    scheduled_date: date


class WorkOrderCreate(WorkOrderBase):
    priority: Literal["low", "normal", "high", "urgent"] = "normal"


class WorkOrderUpdate(BaseModel):
    status: Optional[Literal["pending", "in_progress", "completed", "on_hold"]] = None
    current_station: Optional[Literal["final_test", "pack"]] = None
    priority: Optional[Literal["low", "normal", "high", "urgent"]] = None
    scheduled_date: Optional[date] = None


class WorkOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wo_number: str
    product_code: str
    product_name: str
    quantity: int
    completed_quantity: int
    status: Literal["pending", "in_progress", "completed", "on_hold"]
    current_station: Literal["final_test", "pack"]
    priority: Literal["low", "normal", "high", "urgent"]
    scheduled_date: date
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkOrderListResponse(BaseModel):
    items: List[WorkOrderResponse]
    total: int
    page: int
    page_size: int


class StartTestRequest(BaseModel):
    operator_id: str = Field(max_length=50)
    serial_number: str = Field(max_length=50)


# TestResult Schemas
class TestResultBase(BaseModel):
    work_order_id: str
    serial_number: str = Field(max_length=50)
    voltage: float
    current: float
    resistance: float
    operator_id: str = Field(max_length=50)


class TestResultCreate(TestResultBase):
    voltage_min: Optional[float] = None
    voltage_max: Optional[float] = None
    current_min: Optional[float] = None
    current_max: Optional[float] = None
    resistance_min: Optional[float] = None
    resistance_max: Optional[float] = None
    test_equipment_id: Optional[str] = Field(default=None, max_length=50)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_order_id: str
    serial_number: str
    voltage: float
    voltage_min: Optional[float] = None
    voltage_max: Optional[float] = None
    current: float
    current_min: Optional[float] = None
    current_max: Optional[float] = None
    resistance: float
    resistance_min: Optional[float] = None
    resistance_max: Optional[float] = None
    result: Literal["pass", "fail", "pending"]
    test_equipment_id: Optional[str] = None
    operator_id: str
    tested_at: datetime
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int


# ChecklistItem Schema
class ChecklistItem(BaseModel):
    item_number: int = Field(ge=1)
    description: str = Field(max_length=200)
    result: Literal["pass", "fail", "na", "pending"] = "pending"
    photo_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=200)


# Inspection Schemas
class InspectionBase(BaseModel):
    work_order_id: str
    serial_number: str = Field(max_length=50)
    operator_id: str = Field(max_length=50)


class InspectionCreate(InspectionBase):
    pass


class InspectionUpdate(BaseModel):
    checklist_items: Optional[List[ChecklistItem]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class InspectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_order_id: str
    serial_number: str
    status: Literal["pending", "in_progress", "completed"]
    checklist_items: List[ChecklistItem]
    overall_result: Optional[Literal["pass", "fail", "pending"]] = None
    operator_id: str
    signature_timestamp: Optional[datetime] = None
    signature_meaning: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InspectionListResponse(BaseModel):
    items: List[InspectionResponse]
    total: int
    page: int
    page_size: int


class CompleteInspectionRequest(BaseModel):
    operator_id: str = Field(max_length=50)
    password: str = Field(max_length=100)
    signature_meaning: str = Field(max_length=100)


# Defect Schemas
class DefectBase(BaseModel):
    work_order_id: str
    serial_number: str = Field(max_length=50)
    defect_code: str = Field(max_length=20)
    severity: Literal["critical", "major", "minor"]
    reported_by: str = Field(max_length=50)


class DefectCreate(DefectBase):
    defect_description: Optional[str] = Field(default=None, max_length=200)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class DefectUpdate(BaseModel):
    defect_description: Optional[str] = Field(default=None, max_length=200)
    containment_action: Optional[str] = Field(default=None, max_length=500)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    work_order_id: str
    serial_number: str
    defect_code: str
    defect_description: Optional[str] = None
    severity: Literal["critical", "major", "minor"]
    status: Literal["open", "contained", "resolved"]
    disposition: Optional[Literal["pending", "rework", "scrap", "use_as_is"]] = None
    containment_action: Optional[str] = None
    photo_url: Optional[str] = None
    reported_by: str
    approved_by: Optional[str] = None
    approval_timestamp: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int


class DefectDispositionRequest(BaseModel):
    disposition: Literal["rework", "scrap", "use_as_is"]
    approved_by: str = Field(max_length=50)
    password: str = Field(max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


# SerialNumber Schemas
class SerialNumberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    serial_number: str
    work_order_id: str
    product_code: str
    status: Literal["pending", "testing", "passed", "failed", "on_hold", "packed", "shipped"]
    is_quarantined: bool
    quarantine_reason: Optional[str] = None
    quarantined_at: Optional[datetime] = None
    quarantined_by: Optional[str] = None
    released_at: Optional[datetime] = None
    released_by: Optional[str] = None
    container_barcode: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SerialNumberListResponse(BaseModel):
    items: List[SerialNumberResponse]
    total: int
    page: int
    page_size: int


class QuarantineRequest(BaseModel):
    reason: str = Field(max_length=200)
    quarantined_by: str = Field(max_length=50)


class ReleaseRequest(BaseModel):
    released_by: str = Field(max_length=50)
    password: str = Field(max_length=100)
    notes: Optional[str] = Field(default=None, max_length=500)


# PackVerification Schemas
class PackVerificationCreate(BaseModel):
    serial_number: str = Field(max_length=50)
    container_barcode: str = Field(max_length=50)
    operator_id: str = Field(max_length=50)


class PackVerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    serial_number_id: str
    serial_number: str
    work_order_id: str
    container_barcode: str
    status: Literal["verified", "rejected"]
    rejection_reason: Optional[str] = None
    operator_id: str
    verified_at: datetime
    created_at: datetime


class PackVerificationListResponse(BaseModel):
    items: List[PackVerificationResponse]
    total: int
    page: int
    page_size: int


# DefectCode Schemas
class DefectCodeBase(BaseModel):
    code: str = Field(max_length=20)
    description: str = Field(max_length=200)
    severity: Literal["critical", "major", "minor"]
    category: str = Field(max_length=50)


class DefectCodeCreate(DefectCodeBase):
    is_active: bool = True


class DefectCodeUpdate(BaseModel):
    description: Optional[str] = Field(default=None, max_length=200)
    severity: Optional[Literal["critical", "major", "minor"]] = None
    category: Optional[str] = Field(default=None, max_length=50)
    is_active: Optional[bool] = None


class DefectCodeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    description: str
    severity: Literal["critical", "major", "minor"]
    category: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DefectCodeListResponse(BaseModel):
    items: List[DefectCodeResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardMetrics(BaseModel):
    shift: str
    units_tested: int
    units_passed: int
    units_failed: int
    first_pass_yield: float
    defect_count: int
    units_packed: int
    units_on_hold: int
    last_updated: datetime


class TopDefect(BaseModel):
    defect_code: str
    description: str
    count: int
    severity: str


class DefectsBySeverity(BaseModel):
    critical: int
    major: int
    minor: int


class DefectSummary(BaseModel):
    shift: str
    total_defects: int
    top_defects: List[TopDefect]
    defects_by_severity: DefectsBySeverity
    last_updated: datetime