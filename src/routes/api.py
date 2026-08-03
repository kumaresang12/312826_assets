from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Authentication endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body.email, body.password)

@router.post("/auth/logout")
def logout_user(store: dict[str, Any] = Depends(get_store)):
    return {"message": "Logged out successfully"}

# Patient endpoints
@router.get("/patients/me", response_model=PatientResponse)
def get_patient_profile(store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real app, extract from JWT token
    current_user_id = "patient-user-1"
    patient = core.get_patient_by_user(store, current_user_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/me", response_model=PatientResponse)
def update_patient_profile(body: PatientUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real app, extract from JWT token
    current_user_id = "patient-user-1"
    updated_patient = core.update_patient(store, current_user_id, body)
    if not updated_patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return updated_patient

@router.get("/patients/me/appointments", response_model=AppointmentListResponse)
def get_patient_appointments(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current patient - in real app, extract from JWT token
    current_patient_id = "patient-1"
    return core.get_appointments(
        store, patient_id=current_patient_id, status=status, page=page, page_size=20
    )

# Doctor endpoints
@router.get("/doctors", response_model=DoctorListResponse)
def get_doctors(
    specialization: Optional[str] = Query(None),
    availability_date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(store, specialization=specialization, availability_date=availability_date)

@router.get("/doctors/{id}/availability", response_model=AvailabilitySlotListResponse)
def get_doctor_availability(
    id: str,
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.get_doctor(store, id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    return core.get_availability_slots(store, doctor_id=id, start_date=start_date, end_date=end_date)

@router.get("/doctors/me", response_model=DoctorResponse)
def get_doctor_profile(store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real app, extract from JWT token
    current_user_id = "doctor-user-1"
    doctor = core.get_doctor_by_user(store, current_user_id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.get("/doctors/me/availability", response_model=AvailabilitySlotListResponse)
def get_doctor_own_availability(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current doctor - in real app, extract from JWT token
    current_doctor_id = "doctor-1"
    return core.get_availability_slots(store, doctor_id=current_doctor_id, start_date=start_date, end_date=end_date)

@router.post("/doctors/me/availability", response_model=AvailabilitySlotResponse, status_code=201)
def create_availability_slot(
    body: AvailabilitySlotCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current doctor - in real app, extract from JWT token
    current_doctor_id = "doctor-1"
    return core.create_availability_slot(store, current_doctor_id, body)

@router.get("/doctors/me/appointments", response_model=AppointmentListResponse)
def get_doctor_appointments(
    date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current doctor - in real app, extract from JWT token
    current_doctor_id = "doctor-1"
    return core.get_appointments(
        store, doctor_id=current_doctor_id, date=date, status=status, page=1, page_size=20
    )

# Appointment endpoints
@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # Mock current patient - in real app, extract from JWT token
    current_patient_id = "patient-1"
    return core.create_appointment(store, current_patient_id, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def cancel_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock current user - in real app, extract from JWT token
    current_user_id = "patient-user-1"
    success = core.cancel_appointment(store, id, current_user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")

# Availability slot management
@router.put("/availability-slots/{id}", response_model=AvailabilitySlotResponse)
def update_availability_slot(
    id: str,
    body: AvailabilitySlotUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    updated_slot = core.update_availability_slot(store, id, body)
    if not updated_slot:
        raise HTTPException(status_code=404, detail="Availability slot not found")
    return updated_slot

@router.delete("/availability-slots/{id}", status_code=204)
def delete_availability_slot(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_availability_slot(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Availability slot not found")

# Admin endpoints
@router.get("/admin/appointments", response_model=AppointmentListResponse)
def get_all_appointments(
    status: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    patient_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store,
        patient_id=patient_id,
        doctor_id=doctor_id,
        status=status,
        date=date,
        page=page,
        page_size=20
    )

@router.post("/admin/appointments/{id}/approve", response_model=AppointmentResponse)
def approve_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.approve_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.post("/admin/appointments/{id}/reject", response_model=AppointmentResponse)
def reject_appointment(
    id: str,
    body: RejectAppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.reject_appointment(store, id, body.reason)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.get("/admin/users", response_model=UserListResponse)
def get_all_users(
    role: Optional[str] = Query(None),
    active_only: bool = Query(True),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        role=role,
        active_only=active_only,
        search=search,
        page=page,
        page_size=20
    )

@router.get("/admin/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    entity_type: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        entity_type=entity_type,
        action=action,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=20
    )