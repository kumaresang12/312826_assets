from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse,
    MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordResponse,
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
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    status_filter = [status] if status else []
    result = core.get_patients(store, search=search, status=status_filter, page=page, page_size=page_size)
    return {
        "items": result["patients"],
        "total": result["pagination"]["total_items"],
        "page": page,
        "page_size": page_size
    }

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_patient(store, id):
        raise HTTPException(status_code=404, detail="Patient not found")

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
    status_filter = [status] if status else []
    result = core.get_appointments(
        store, 
        patient_id=patient_id,
        provider_id=provider_id, 
        status=status_filter,
        date_from=date_from,
        date_to=date_to,
        page=page, 
        page_size=page_size
    )
    return {
        "items": result["appointments"],
        "total": result["pagination"]["total_items"],
        "page": page,
        "page_size": page_size
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(id: str, body: AppointmentUpdate, store: dict[str, Any] = Depends(get_store)):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_appointment(store, id):
        raise HTTPException(status_code=404, detail="Appointment not found")

# Medical Record endpoints
@router.get("/medical-records")
def get_medical_records(
    patient_id: Optional[str] = Query(None),
    record_type: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    record_type_filter = [record_type] if record_type else []
    result = core.get_medical_records(
        store,
        patient_id=patient_id,
        record_type=record_type_filter,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["medical_records"],
        "total": result["pagination"]["total_items"],
        "page": page,
        "page_size": page_size
    }

@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
def create_medical_record(body: MedicalRecordCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_medical_record(store, body)

@router.get("/medical-records/{id}", response_model=MedicalRecordResponse)
def get_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_medical_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

@router.put("/medical-records/{id}", response_model=MedicalRecordResponse)
def update_medical_record(id: str, body: MedicalRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_medical_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

@router.delete("/medical-records/{id}", status_code=204)
def delete_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_medical_record(store, id):
        raise HTTPException(status_code=404, detail="Medical record not found")

# Provider endpoints
@router.get("/providers")
def get_providers(
    specialty: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    status_filter = [status] if status else []
    result = core.get_providers(store, specialty=specialty, status=status_filter, page=page, page_size=page_size)
    return {
        "items": result["providers"],
        "total": result["pagination"]["total_items"],
        "page": page,
        "page_size": page_size
    }