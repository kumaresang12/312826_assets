"""API route handlers."""
from typing import Any, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    DoctorCreate, DoctorUpdate, DoctorResponse, DoctorListResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordResponse, MedicalRecordListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    gender: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all patients with filtering and pagination."""
    return core.get_patients(
        store,
        search=search,
        status=status,
        gender=gender,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Register a new patient."""
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get patient details."""
    result = core.get_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update patient information."""
    result = core.update_patient(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a patient record."""
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Doctor Routes
@router.get("/doctors", response_model=DoctorListResponse)
def list_doctors(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all doctors with filtering."""
    return core.get_doctors(
        store,
        search=search,
        department=department,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/doctors", response_model=DoctorResponse, status_code=201)
def create_doctor(
    body: DoctorCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Add a new doctor."""
    result = core.create_doctor(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/doctors/{doctor_id}", response_model=DoctorResponse)
def get_doctor(
    doctor_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get doctor details."""
    result = core.get_doctor(store, doctor_id)
    if not result:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return result


@router.put("/doctors/{doctor_id}", response_model=DoctorResponse)
def update_doctor(
    doctor_id: str,
    body: DoctorUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update doctor information."""
    result = core.update_doctor(store, doctor_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/doctors/{doctor_id}", status_code=204)
def delete_doctor(
    doctor_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove a doctor."""
    success = core.delete_doctor(store, doctor_id)
    if not success:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return None


# Appointment Routes
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    patient_id: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all appointments with filtering."""
    return core.get_appointments(
        store,
        patient_id=patient_id,
        doctor_id=doctor_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Schedule a new appointment."""
    patient = core.get_patient(store, body.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    doctor = core.get_doctor(store, body.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return core.create_appointment(store, body)


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get appointment details."""
    result = core.get_appointment(store, appointment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str,
    body: AppointmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update appointment."""
    if body.doctor_id:
        doctor = core.get_doctor(store, body.doctor_id)
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")
    result = core.update_appointment(store, appointment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


@router.delete("/appointments/{appointment_id}", status_code=204)
def delete_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Cancel/delete appointment."""
    success = core.delete_appointment(store, appointment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


# Medical Record Routes
@router.get("/medical-records", response_model=MedicalRecordListResponse)
def list_medical_records(
    patient_id: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    record_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="record_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List medical records with filtering."""
    return core.get_medical_records(
        store,
        patient_id=patient_id,
        doctor_id=doctor_id,
        record_type=record_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
def create_medical_record(
    body: MedicalRecordCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new medical record."""
    patient = core.get_patient(store, body.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    doctor = core.get_doctor(store, body.doctor_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if body.appointment_id:
        appointment = core.get_appointment(store, body.appointment_id)
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
    return core.create_medical_record(store, body)


@router.get("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def get_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get medical record details."""
    result = core.get_medical_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return result


@router.put("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def update_medical_record(
    record_id: str,
    body: MedicalRecordUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update medical record."""
    result = core.update_medical_record(store, record_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return result


@router.delete("/medical-records/{record_id}", status_code=204)
def delete_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete medical record."""
    success = core.delete_medical_record(store, record_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return None


# Dashboard Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)