from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientUpdate, PatientResponse,
    AppointmentRequest, AppointmentUpdate, AppointmentResponse,
    MedicalRecordRequest, MedicalRecordUpdate, MedicalRecordResponse,
    DoctorResponse
)
from src.services import core

router = APIRouter()

# Health check (handled in main.py)

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(default=None),
    species: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(store, search=search, species=species, status=status, page=page, page_size=page_size)
    return {
        "patients": result["patients"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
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
    # Convert to update schema by creating a dict with all fields
    update_data = PatientUpdate(**body.model_dump())
    patient = core.update_patient(store, id, update_data)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store, 
        date_from=date_from, 
        date_to=date_to, 
        doctor_id=doctor_id, 
        status=status, 
        page=page, 
        page_size=page_size
    )
    return {
        "appointments": result["appointments"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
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
    # Convert to update schema
    update_data = AppointmentUpdate(**body.model_dump())
    appointment = core.update_appointment(store, id, update_data)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

# Medical record endpoints
@router.get("/medical-records")
def get_medical_records(
    patient_id: Optional[str] = Query(default=None),
    record_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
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
        page=page,
        page_size=page_size
    )
    return {
        "records": result["records"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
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
    # Convert to update schema
    update_data = MedicalRecordUpdate(**body.model_dump())
    record = core.update_medical_record(store, id, update_data)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

# Doctor endpoints
@router.get("/doctors")
def get_doctors(store: dict[str, Any] = Depends(get_store)):
    doctors = core.get_doctors(store)
    return {"doctors": doctors}