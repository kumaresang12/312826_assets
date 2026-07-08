from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from enum import Enum

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination Response Schema
class PaginationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total: int = Field(ge=0)
    pages: int = Field(ge=0)

# Student Result Lookup Request
class StudentLookupRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    roll_number: str = Field(min_length=6, max_length=12)
    date_of_birth: date

# Student Result Response
class StudentResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    roll_number: str
    name: str
    physics_score: int = Field(ge=0, le=180)
    chemistry_score: int = Field(ge=0, le=180)
    biology_score: int = Field(ge=0, le=180)
    total_score: int = Field(ge=0, le=720)
    percentile: float = Field(ge=0.0, le=100.0)
    all_india_rank: int = Field(ge=1)
    state_rank: int = Field(ge=1)
    category_rank: int = Field(ge=1)
    qualification_status: Literal["QUALIFIED", "NOT_QUALIFIED"]

# Result Publication Base
class ResultPublicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    exam_date: date
    cutoff_general: Optional[int] = Field(None, ge=0, le=720)
    cutoff_obc: Optional[int] = Field(None, ge=0, le=720)
    cutoff_sc: Optional[int] = Field(None, ge=0, le=720)
    cutoff_st: Optional[int] = Field(None, ge=0, le=720)

# Result Publication Create Request
class ResultPublicationRequest(ResultPublicationBase):
    pass

# Result Publication Update Request
class ResultPublicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    exam_date: Optional[date] = None
    cutoff_general: Optional[int] = Field(None, ge=0, le=720)
    cutoff_obc: Optional[int] = Field(None, ge=0, le=720)
    cutoff_sc: Optional[int] = Field(None, ge=0, le=720)
    cutoff_st: Optional[int] = Field(None, ge=0, le=720)

# Result Publication Response
class ResultPublicationResponse(ResultPublicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["DRAFT", "VALIDATED", "SCHEDULED", "PUBLISHED", "UNPUBLISHED"]
    total_students: int = Field(ge=0)
    validation_errors: int = Field(ge=0, default=0)
    published_at: Optional[datetime] = None
    scheduled_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Validation Response
class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["VALIDATING", "COMPLETED", "FAILED"]
    total_records: int = Field(ge=0)
    valid_records: int = Field(ge=0)
    error_count: int = Field(ge=0)
    errors: Optional[List[dict[str, Any]]] = None

# Publish Request
class PublishRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    scheduled_at: Optional[datetime] = None

# Audit Log Response
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timestamp: datetime
    action: Literal["CREATE", "UPDATE", "DELETE", "PUBLISH", "UNPUBLISH", "LOOKUP"]
    entity_type: Literal["result_publication", "student_lookup"]
    entity_id: str
    ip_address: str
    user_agent: Optional[str] = None
    details: Optional[dict[str, Any]] = None
    created_at: datetime

# Health Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str