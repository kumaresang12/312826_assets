"""Pydantic v2 schemas for Tenant Management Portal API"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from enum import Enum


class TenantStatus(str, Enum):
    DRAFTING = "drafting"
    PROVISIONING = "provisioning"
    READY_FOR_ACTIVATION = "ready_for_activation"
    ACTIVE = "active"
    SUSPENDED = "suspended"
    PROVISIONING_FAILED = "provisioning_failed"


class HeadcountRange(str, Enum):
    RANGE_1_50 = "1-50"
    RANGE_51_200 = "51-200"
    RANGE_201_500 = "201-500"
    RANGE_501_1000 = "501-1000"
    RANGE_1001_5000 = "1001-5000"
    RANGE_5001_10000 = "5001-10000"
    RANGE_10001_PLUS = "10001+"


class OwnerRole(str, Enum):
    PRIMARY = "primary"
    SECONDARY = "secondary"


class SortBy(str, Enum):
    NAME = "name"
    ORGANISATION = "organisation"
    STATUS = "status"
    CREATED_AT = "created_at"
    UPDATED_AT = "updated_at"


class SortOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"


# Request schemas
class TenantCreateRequest(BaseModel):
    name: str = Field(..., max_length=255, pattern=r"^[a-zA-Z0-9\s\-_]+$")
    organisation: str = Field(..., max_length=255)
    region: Optional[str] = Field(None, max_length=50)
    industry: Optional[str] = Field(None, max_length=100)
    headcount_range: Optional[HeadcountRange] = None
    mission: Optional[str] = Field(None, max_length=2000)


class TenantUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255, pattern=r"^[a-zA-Z0-9\s\-_]+$")
    organisation: Optional[str] = Field(None, max_length=255)
    region: Optional[str] = Field(None, max_length=50)
    industry: Optional[str] = Field(None, max_length=100)
    headcount_range: Optional[HeadcountRange] = None
    mission: Optional[str] = Field(None, max_length=2000)
    status: Optional[TenantStatus] = None


# Response schemas
class TenantOwnerResponse(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_email: str
    role: OwnerRole
    created_at: datetime


class TenantResponse(BaseModel):
    id: str
    name: str
    organisation: str
    region: str
    industry: Optional[str] = None
    headcount_range: Optional[str] = None
    mission: Optional[str] = None
    status: TenantStatus
    owners: list[TenantOwnerResponse] = []
    created_at: datetime
    updated_at: datetime


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class TenantListResponse(BaseModel):
    items: list[TenantResponse]
    pagination: PaginationMeta


class TenantMetricsResponse(BaseModel):
    total: int
    active: int
    ready_for_activation: int
    drafting: int
    provisioning: int
    suspended: int
    provisioning_failed: int


class HealthResponse(BaseModel):
    status: str
    timestamp: datetime


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None
