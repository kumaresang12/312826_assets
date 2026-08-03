from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Health check
class HealthResponse(BaseModel):
    status: str

# Cloud Account schemas
class CloudAccountBase(BaseModel):
    account_name: str = Field(max_length=255)
    cloud_provider: Literal['aws', 'azure', 'gcp']
    external_account_id: str = Field(max_length=255)
    is_active: bool = True

class CloudAccountRequest(CloudAccountBase):
    credentials: Optional[dict[str, Any]] = None

class CloudAccountUpdate(BaseModel):
    account_name: Optional[str] = Field(None, max_length=255)
    credentials: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None

class CloudAccountResponse(CloudAccountBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive', 'error']
    last_sync_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Cost Data schemas
class CostDataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    date: date
    cloud_provider: Literal['aws', 'azure', 'gcp']
    account_id: str
    account_name: str
    total_cost: Decimal
    currency: str
    validation_status: Literal['validated', 'pending', 'failed']
    data_source: str
    ingestion_timestamp: datetime

# Cost Alert schemas
class CostAlertBase(BaseModel):
    name: str = Field(max_length=255)
    alert_type: Literal['threshold_breach', 'month_over_month', 'anomaly']
    threshold_value: Decimal = Field(gt=0)
    threshold_type: Literal['percentage', 'absolute']

class CostAlertRequest(CostAlertBase):
    description: Optional[str] = Field(None, max_length=1000)
    account_id: Optional[str] = None
    cloud_provider: Optional[Literal['aws', 'azure', 'gcp']] = None
    is_enabled: bool = True

class CostAlertUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    threshold_value: Optional[Decimal] = Field(None, gt=0)
    threshold_type: Optional[Literal['percentage', 'absolute']] = None
    account_id: Optional[str] = None
    cloud_provider: Optional[Literal['aws', 'azure', 'gcp']] = None
    is_enabled: Optional[bool] = None

class CostAlertResponse(CostAlertBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: Optional[str] = None
    account_id: Optional[str] = None
    cloud_provider: Optional[Literal['aws', 'azure', 'gcp']] = None
    is_enabled: bool
    status: Literal['active', 'resolved', 'snoozed']
    severity: Literal['low', 'medium', 'high']
    last_triggered_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Paginated responses
class CloudAccountListResponse(BaseModel):
    accounts: List[CloudAccountResponse]
    total: int
    page: int
    page_size: int

class CostDataListResponse(BaseModel):
    cost_records: List[CostDataResponse]
    total: int
    page: int
    page_size: int
    summary: dict[str, Any]

class CostAlertListResponse(BaseModel):
    alerts: List[CostAlertResponse]
    total: int
    page: int
    page_size: int

# Dashboard schemas
class DashboardSummaryResponse(BaseModel):
    total_spend: Decimal
    spend_by_provider: dict[str, Decimal]
    month_over_month_change: Decimal
    active_alerts: int
    top_spending_accounts: List[dict[str, Any]]
    monthly_trend: List[dict[str, Any]]

# Alert resolution schema
class AlertResolutionRequest(BaseModel):
    resolution_notes: Optional[str] = Field(None, max_length=500)

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None