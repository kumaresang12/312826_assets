from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    PatientCreateRequest, PatientUpdateRequest, PatientResponse,
    AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentResponse,
    ClinicianCreateRequest, ClinicianUpdateRequest, ClinicianResponse,
    MedicalRecordCreateRequest, MedicalRecordUpdateRequest, MedicalRecordResponse,
    DashboardStatsResponse, PaginationMeta
)

router = APIRouter()

# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: str = Query(default=None),
    status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(store, search=search, status=status, page=page, page_size=page_size)
    return {
        "data": result["patients"],
        "pagination": result["pagination"]
    }

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdateRequest, store: dict[str, Any] = Depends(get_store)):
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
    patient_id: str = Query(default=None),
    clinician_id: str = Query(default=None),
    status: str = Query(default=None),
    date_from: str = Query(default=None),
    date_to: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store, 
        patient_id=patient_id,
        clinician_id=clinician_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["appointments"],
        "pagination": result["pagination"]
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(id: str, body: AppointmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_appointment(store, id):
        raise HTTPException(status_code=404, detail="Appointment not found")

# Clinician endpoints
@router.get("/clinicians")
def get_clinicians(
    specialization: str = Query(default=None),
    status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_clinicians(
        store,
        specialization=specialization,
        status=status,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["clinicians"],
        "pagination": result["pagination"]
    }

@router.post("/clinicians", response_model=ClinicianResponse, status_code=201)
def create_clinician(body: ClinicianCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_clinician(store, body)

@router.get("/clinicians/{id}", response_model=ClinicianResponse)
def get_clinician(id: str, store: dict[str, Any] = Depends(get_store)):
    clinician = core.get_clinician(store, id)
    if not clinician:
        raise HTTPException(status_code=404, detail="Clinician not found")
    return clinician

@router.put("/clinicians/{id}", response_model=ClinicianResponse)
def update_clinician(id: str, body: ClinicianUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    clinician = core.update_clinician(store, id, body)
    if not clinician:
        raise HTTPException(status_code=404, detail="Clinician not found")
    return clinician

@router.delete("/clinicians/{id}", status_code=204)
def delete_clinician(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_clinician(store, id):
        raise HTTPException(status_code=404, detail="Clinician not found")

# Medical Record endpoints
@router.get("/medical-records")
def get_medical_records(
    patient_id: str = Query(default=None),
    record_type: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_medical_records(
        store,
        patient_id=patient_id,
        record_type=record_type,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["medical_records"],
        "pagination": result["pagination"]
    }

@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
def create_medical_record(body: MedicalRecordCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_medical_record(store, body)

@router.get("/medical-records/{id}", response_model=MedicalRecordResponse)
def get_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_medical_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

@router.put("/medical-records/{id}", response_model=MedicalRecordResponse)
def update_medical_record(id: str, body: MedicalRecordUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_medical_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record

@router.delete("/medical-records/{id}", status_code=204)
def delete_medical_record(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_medical_record(store, id):
        raise HTTPException(status_code=404, detail="Medical record not found")

# Dashboard stats endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)