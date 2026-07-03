from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Patient Schemas
class PatientBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    mrn: str = Field(max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact: Optional[str] = Field(default=None, max_length=200)
    insurance_info: Optional[str] = Field(default=None, max_length=500)
    status: Literal["active", "discharged", "transferred"] = "active"

class PatientRequest(PatientBase):
    pass

class PatientUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    mrn: Optional[str] = Field(default=None, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact: Optional[str] = Field(default=None, max_length=200)
    insurance_info: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "discharged", "transferred"]] = None

class PatientResponse(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Medication Schemas
class MedicationBase(BaseModel):
    name: str = Field(max_length=200)
    generic_name: Optional[str] = Field(default=None, max_length=200)
    dosage: Decimal = Field(ge=0)
    unit: str = Field(max_length=50)
    category: str = Field(max_length=100)
    contraindications: Optional[str] = None
    side_effects: Optional[str] = None
    barcode: Optional[str] = Field(default=None, max_length=100)

class MedicationRequest(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    generic_name: Optional[str] = Field(default=None, max_length=200)
    dosage: Optional[Decimal] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=50)
    category: Optional[str] = Field(default=None, max_length=100)
    contraindications: Optional[str] = None
    side_effects: Optional[str] = None
    barcode: Optional[str] = Field(default=None, max_length=100)

class MedicationResponse(MedicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Administration Schemas
class AdministrationBase(BaseModel):
    patient_id: str
    medication_id: str
    dosage: Decimal = Field(ge=0)
    scheduled_time: datetime
    route: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = None
    status: Literal["scheduled", "administered", "missed", "cancelled"] = "scheduled"

class AdministrationRequest(AdministrationBase):
    pass

class AdministrationUpdate(BaseModel):
    patient_id: Optional[str] = None
    medication_id: Optional[str] = None
    dosage: Optional[Decimal] = Field(default=None, ge=0)
    scheduled_time: Optional[datetime] = None
    route: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = None
    status: Optional[Literal["scheduled", "administered", "missed", "cancelled"]] = None

class AdministrationResponse(AdministrationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    medication_name: str
    administered_time: Optional[datetime] = None
    administered_by: Optional[str] = Field(default=None, max_length=100)
    created_at: datetime
    updated_at: datetime

# Lab Result Schemas
class LabResultBase(BaseModel):
    patient_id: str
    test_type: str = Field(max_length=100)
    test_name: str = Field(max_length=200)
    result_value: Optional[str] = Field(default=None, max_length=500)
    reference_range: Optional[str] = Field(default=None, max_length=100)
    unit: Optional[str] = Field(default=None, max_length=50)
    status: Literal["pending", "completed", "critical"] = "pending"
    notes: Optional[str] = None
    specimen_id: Optional[str] = Field(default=None, max_length=100)

class LabResultRequest(LabResultBase):
    pass

class LabResultUpdate(BaseModel):
    patient_id: Optional[str] = None
    test_type: Optional[str] = Field(default=None, max_length=100)
    test_name: Optional[str] = Field(default=None, max_length=200)
    result_value: Optional[str] = Field(default=None, max_length=500)
    reference_range: Optional[str] = Field(default=None, max_length=100)
    unit: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["pending", "completed", "critical"]] = None
    notes: Optional[str] = None
    specimen_id: Optional[str] = Field(default=None, max_length=100)

class LabResultResponse(LabResultBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_name: str
    ordered_by: Optional[str] = Field(default=None, max_length=100)
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Audit Log Schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str = Field(max_length=100)
    user_name: str = Field(max_length=200)
    action_type: Literal["create", "read", "update", "delete", "login", "logout"]
    resource_type: Literal["patient", "medication", "administration", "lab_result"]
    resource_id: Optional[str] = None
    ip_address: str = Field(max_length=45)
    user_agent: Optional[str] = Field(default=None, max_length=500)
    details: Optional[dict[str, Any]] = None
    timestamp: datetime