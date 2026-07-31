from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# WorkOrder Schemas
class WorkOrderBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wo_number: str = Field(max_length=20)
    part_number: str = Field(max_length=30)
    part_description: Optional[str] = Field(default=None, max_length=200)
    quantity_ordered: int = Field(ge=1)
    priority: int = Field(ge=1, le=5)
    scheduled_start: datetime
    scheduled_end: Optional[datetime] = None
    line_id: str = Field(max_length=10)
    bom_revision: Optional[str] = Field(default=None, max_length=10)
    routing: Optional[str] = Field(default=None, max_length=20)


class WorkOrderCreate(WorkOrderBase):
    pass


class WorkOrderUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    part_description: Optional[str] = Field(default=None, max_length=200)
    quantity_ordered: Optional[int] = Field(default=None, ge=1)
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    scheduled_start: Optional[datetime] = None
    scheduled_end: Optional[datetime] = None
    supervisor_id: Optional[str] = Field(default=None, max_length=10)
    hold_reason: Optional[str] = Field(default=None, max_length=100)


class WorkOrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wo_number: str
    part_number: str
    part_description: Optional[str] = None
    quantity_ordered: int
    quantity_produced: int
    quantity_scrapped: int
    status: Literal["Queued", "Active", "On Hold", "Complete", "Cancelled"]
    priority: int
    scheduled_start: datetime
    scheduled_end: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    line_id: str
    supervisor_id: Optional[str] = None
    hold_reason: Optional[str] = None
    bom_revision: Optional[str] = None
    routing: Optional[str] = None
    progress_percent: float
    created_at: datetime
    updated_at: datetime


class WorkOrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkOrderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StartWorkOrderRequest(BaseModel):
    operator_id: str = Field(max_length=10)


class CompleteWorkOrderRequest(BaseModel):
    operator_id: str = Field(max_length=10)
    quantity_good: int = Field(ge=0)
    quantity_scrap: int = Field(ge=0)


class HoldWorkOrderRequest(BaseModel):
    supervisor_id: str = Field(max_length=10)
    hold_reason: Literal["Material Shortage", "Quality Issue", "Equipment Down", "Scheduling Conflict", "Other"]


class ResumeWorkOrderRequest(BaseModel):
    supervisor_id: str = Field(max_length=10)


# StationSignoff Schemas
class StationSignoffBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    work_order_id: str
    station_id: str = Field(max_length=10)
    sequence_number: int = Field(ge=1)
    operator_id: str = Field(max_length=10)
    duration_minutes: Optional[int] = Field(default=None, ge=0)


class StationSignoffCreate(StationSignoffBase):
    pass


class StationSignoffUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["Pending", "Complete", "Skipped"]] = None
    duration_minutes: Optional[int] = Field(default=None, ge=0)


class StationSignoffResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_order_id: str
    wo_number: str
    station_id: str
    sequence_number: int
    operator_id: str
    timestamp: datetime
    status: Literal["Pending", "Complete", "Skipped"]
    duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class StationSignoffListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StationSignoffResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# QualityCheck Schemas
class QualityCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    work_order_id: str
    inspector_id: str = Field(max_length=10)
    checkpoint_id: str = Field(max_length=10)
    result: Literal["Pass", "Fail", "Conditional"]
    defect_code_id: Optional[str] = None
    defect_severity: Optional[Literal["Minor", "Major", "Critical"]] = None
    disposition: Optional[Literal["Rework", "Scrap", "Use As Is"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityCheckCreate(QualityCheckBase):
    pass


class QualityCheckUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    result: Optional[Literal["Pass", "Fail", "Conditional"]] = None
    defect_code_id: Optional[str] = None
    defect_severity: Optional[Literal["Minor", "Major", "Critical"]] = None
    disposition: Optional[Literal["Rework", "Scrap", "Use As Is"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_order_id: str
    wo_number: str
    inspector_id: str
    timestamp: datetime
    checkpoint_id: str
    result: Literal["Pass", "Fail", "Conditional"]
    defect_code_id: Optional[str] = None
    defect_code: Optional[str] = None
    defect_description: Optional[str] = None
    defect_severity: Optional[Literal["Minor", "Major", "Critical"]] = None
    disposition: Optional[Literal["Rework", "Scrap", "Use As Is"]] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class QualityCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# MaterialIssue Schemas
class MaterialIssueBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    work_order_id: str
    part_number: str = Field(max_length=30)
    station_id: str = Field(max_length=10)
    reported_by: str = Field(max_length=10)
    issue_type: Literal["Shortage", "Defect", "Wrong Part"]
    notes: Optional[str] = Field(default=None, max_length=500)


class MaterialIssueCreate(MaterialIssueBase):
    pass


class MaterialIssueUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["Open", "Assigned", "Resolved", "Cancelled"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = Field(default=None, max_length=500)


class MaterialIssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    work_order_id: str
    wo_number: str
    part_number: str
    station_id: str
    reported_by: str
    reported_time: datetime
    issue_type: Literal["Shortage", "Defect", "Wrong Part"]
    status: Literal["Open", "Assigned", "Resolved", "Cancelled"]
    assigned_to: Optional[str] = None
    resolved_time: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    notes: Optional[str] = None
    age_hours: float
    created_at: datetime
    updated_at: datetime


class MaterialIssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MaterialIssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ResolveMaterialIssueRequest(BaseModel):
    resolved_by: str = Field(max_length=10)
    resolution_notes: str = Field(max_length=500)


# DefectCode Schemas
class DefectCodeBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(max_length=10)
    description: str = Field(max_length=100)
    category: Literal["Assembly", "Material", "Cosmetic"]
    is_active: bool = True


class DefectCodeCreate(DefectCodeBase):
    pass


class DefectCodeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = Field(default=None, max_length=100)
    category: Optional[Literal["Assembly", "Material", "Cosmetic"]] = None
    is_active: Optional[bool] = None


class DefectCodeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    description: str
    category: Literal["Assembly", "Material", "Cosmetic"]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DefectCodeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectCodeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    active_work_orders: int
    queued_work_orders: int
    on_hold_work_orders: int
    completed_today: int
    units_produced_today: int
    units_scrapped_today: int
    open_material_issues: int
    open_quality_holds: int
    first_pass_yield_percent: float