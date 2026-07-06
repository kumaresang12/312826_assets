from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate,
    AppointmentRequest, AppointmentResponse, AppointmentUpdate,
    MedicalRecordRequest, MedicalRecordResponse, MedicalRecordUpdate
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["items"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/patients", response_model=PatientResponse, status_code=201)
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

@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_patient(store, id):
        raise HTTPException(status_code=404, detail="Patient not found")

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    patient_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="appointment_datetime"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store,
        patient_id=patient_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["items"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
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

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_appointment(store, id):
        raise HTTPException(status_code=404, detail="Appointment not found")

# Medical Record endpoints
@router.get("/medical-records")
def get_medical_records(
    patient_id: Optional[str] = Query(default=None),
    record_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="record_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_medical_records(
        store,
        patient_id=patient_id,
        record_type=record_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["items"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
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

@router.delete("/medical-records/{id}", status_code=204)
def delete_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_medical_record(store, id):
        raise HTTPException(status_code=404, detail="Medical record not found")