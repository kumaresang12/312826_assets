from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientUpdate, PatientResponse, PatientListResponse,
    DoctorRequest, DoctorUpdate, DoctorResponse, DoctorListResponse,
    AppointmentRequest, AppointmentUpdate, AppointmentResponse, AppointmentListResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(None, description="Search by name or email"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, page=page, page_size=page_size)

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
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.delete("/patients/{id}", status_code=204)
def delete_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_patient(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")

# Doctor endpoints
@router.get("/doctors", response_model=DoctorListResponse)
def get_doctors(
    search: Optional[str] = Query(None, description="Search by name or specialization"),
    specialization: Optional[str] = Query(None, description="Filter by specialization"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(
        store, 
        search=search, 
        specialization=specialization, 
        status=status, 
        page=page, 
        page_size=page_size
    )

@router.post("/doctors", response_model=DoctorResponse, status_code=201)
def create_doctor(
    body: DoctorRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_doctor(store, body)

@router.get("/doctors/{id}", response_model=DoctorResponse)
def get_doctor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.get_doctor(store, id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.put("/doctors/{id}", response_model=DoctorResponse)
def update_doctor(
    id: str,
    body: DoctorRequest,
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.update_doctor(store, id, body)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.delete("/doctors/{id}", status_code=204)
def delete_doctor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_doctor(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Doctor not found")

# Appointment endpoints
@router.get("/appointments", response_model=AppointmentListResponse)
def get_appointments(
    doctor_id: Optional[str] = Query(None, description="Filter by doctor"),
    patient_id: Optional[str] = Query(None, description="Filter by patient"),
    status: Optional[str] = Query(None, description="Filter by status"),
    date_from: Optional[str] = Query(None, description="Filter appointments from date"),
    date_to: Optional[str] = Query(None, description="Filter appointments to date"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store,
        doctor_id=doctor_id,
        patient_id=patient_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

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
    body: AppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_appointment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")