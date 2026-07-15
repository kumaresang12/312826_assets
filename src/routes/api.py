from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientUpdateRequest, PatientResponse,
    AppointmentRequest, AppointmentUpdateRequest, AppointmentResponse,
    DoctorResponse, AdmissionRequest, AdmissionUpdateRequest, AdmissionResponse,
    BedResponse, PrescriptionRequest, PrescriptionUpdateRequest, PrescriptionResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = None,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search, status, page, page_size)

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    body: PatientUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    patient_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(store, patient_id, doctor_id, status, date_from, date_to, page, page_size)

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(
    id: str,
    body: AppointmentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

# Doctor endpoints
@router.get("/doctors")
def get_doctors(
    specialization: Optional[str] = None,
    available: Optional[bool] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(store, specialization, available)

# Admission endpoints
@router.get("/admissions")
def get_admissions(
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    ward: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admissions(store, patient_id, status, ward, page, page_size)

@router.post("/admissions", response_model=AdmissionResponse, status_code=201)
def create_admission(
    body: AdmissionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_admission(store, body)

@router.get("/admissions/{id}", response_model=AdmissionResponse)
def get_admission(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    admission = core.get_admission(store, id)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

@router.put("/admissions/{id}", response_model=AdmissionResponse)
def update_admission(
    id: str,
    body: AdmissionUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    admission = core.update_admission(store, id, body)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

# Bed endpoints
@router.get("/beds")
def get_beds(
    ward: Optional[str] = None,
    status: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_beds(store, ward, status)

# Prescription endpoints
@router.get("/prescriptions")
def get_prescriptions(
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_prescriptions(store, patient_id, status, page, page_size)

@router.post("/prescriptions", response_model=PrescriptionResponse, status_code=201)
def create_prescription(
    body: PrescriptionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_prescription(store, body)

@router.get("/prescriptions/{id}", response_model=PrescriptionResponse)
def get_prescription(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    prescription = core.get_prescription(store, id)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return prescription

@router.put("/prescriptions/{id}", response_model=PrescriptionResponse)
def update_prescription(
    id: str,
    body: PrescriptionUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    prescription = core.update_prescription(store, id, body)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return prescription