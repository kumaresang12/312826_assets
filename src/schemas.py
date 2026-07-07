from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

# System schemas
class SystemBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    type: Literal["production", "testing", "development"]
    status: Literal["active", "maintenance", "offline"]
    location: str = Field(..., max_length=255)
    capacity: Optional[int] = Field(None, ge=0)

class SystemRequest(SystemBase):
    pass

class SystemUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    type: Optional[Literal["production", "testing", "development"]] = None
    status: Optional[Literal["active", "maintenance", "offline"]] = None
    location: Optional[str] = Field(None, max_length=255)
    capacity: Optional[int] = Field(None, ge=0)

class SystemResponse(SystemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Capability schemas
class CapabilityBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["automation", "quality", "monitoring", "control"]
    system_id: str
    version: Optional[str] = Field(None, max_length=50)
    is_critical: bool = False

class CapabilityRequest(CapabilityBase):
    pass

class CapabilityUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["automation", "quality", "monitoring", "control"]] = None
    system_id: Optional[str] = None
    version: Optional[str] = Field(None, max_length=50)
    is_critical: Optional[bool] = None

class CapabilityResponse(CapabilityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    system_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Personnel schemas
class PersonnelBase(BaseModel):
    employee_id: str = Field(..., max_length=50)
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    role: Literal["operator", "technician", "engineer", "supervisor", "manager"]
    department: Literal["production", "maintenance", "quality", "engineering"]
    phone: Optional[str] = Field(None, max_length=50)
    skills: Optional[List[str]] = None
    certifications: Optional[List[str]] = None

class PersonnelRequest(PersonnelBase):
    pass

class PersonnelUpdate(BaseModel):
    employee_id: Optional[str] = Field(None, max_length=50)
    name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["operator", "technician", "engineer", "supervisor", "manager"]] = None
    department: Optional[Literal["production", "maintenance", "quality", "engineering"]] = None
    phone: Optional[str] = Field(None, max_length=50)
    skills: Optional[List[str]] = None
    certifications: Optional[List[str]] = None

class PersonnelResponse(PersonnelBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Pagination schema
class PaginatedSystemsResponse(BaseModel):
    items: List[SystemResponse]
    total: int
    page: int
    pages: int

class PaginatedCapabilitiesResponse(BaseModel):
    items: List[CapabilityResponse]
    total: int
    page: int
    pages: int

class PaginatedPersonnelResponse(BaseModel):
    items: List[PersonnelResponse]
    total: int
    page: int
    pages: int

# Error response schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None