from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate,
    AppointmentRequest, AppointmentResponse, AppointmentUpdate,
    MedicalRecordRequest, MedicalRecordResponse, MedicalRecordUpdate,
    ProviderResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(None),
    insurance_carrier: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(store, search=search, insurance_carrier=insurance_carrier, page=page, page_size=page_size)
    return {
        "patients": result["patients"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/patients", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(body: PatientRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientRequest, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    patient_id: Optional[str] = Query(None),
    provider_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store, 
        patient_id=patient_id,
        provider_id=provider_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "appointments": result["appointments"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def create_appointment(body: AppointmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(id: str, body: AppointmentRequest, store: dict[str, Any] = Depends(get_store)):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_appointment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")

# Medical Records endpoints
@router.get("/medical-records")
def get_medical_records(
    patient_id: Optional[str] = Query(None),
    provider_id: Optional[str] = Query(None),
    visit_type: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_medical_records(
        store,
        patient_id=patient_id,
        provider_id=provider_id,
        visit_type=visit_type,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "records": result["records"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=status.HTTP_201_CREATED)
def create_medical_record(body: MedicalRecordRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_medical_record(store, body)

@router.get("/medical-records/{id}", response_model=MedicalRecordResponse)
def get_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_medical_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

@router.put("/medical-records/{id}", response_model=MedicalRecordResponse)
def update_medical_record(id: str, body: MedicalRecordRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_medical_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

# Provider endpoints
@router.get("/providers")
def get_providers(
    search: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_providers(
        store,
        search=search,
        specialty=specialty,
        status=status,
        page=page,
        page_size=page_size
    )
    return {
        "providers": result["providers"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.get("/providers/{id}", response_model=ProviderResponse)
def get_provider(id: str, store: dict[str, Any] = Depends(get_store)):
    provider = core.get_provider(store, id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider