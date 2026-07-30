from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    ProviderCreate, ProviderUpdate, ProviderResponse, ProviderListResponse,
    ProviderAvailabilityResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentCancelRequest,
    AppointmentResponse, AppointmentListResponse
)
from src.services import core

router = APIRouter()


# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None, max_length=100),
    gender: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_patients(
        store,
        search=search,
        gender=gender,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_patient(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_patient(store, patient_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "has_appointments":
        raise HTTPException(status_code=422, detail="Cannot delete patient with existing appointments")
    return None


# Provider endpoints
@router.get("/providers", response_model=ProviderListResponse)
def list_providers(
    specialty: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_providers(
        store,
        specialty=specialty,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/providers", response_model=ProviderResponse, status_code=201)
def create_provider(
    body: ProviderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_provider(store, body)


@router.get("/providers/{provider_id}", response_model=ProviderResponse)
def get_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_provider(store, provider_id)
    if not result:
        raise HTTPException(status_code=404, detail="Provider not found")
    return result


@router.put("/providers/{provider_id}", response_model=ProviderResponse)
def update_provider(
    provider_id: str,
    body: ProviderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_provider(store, provider_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Provider not found")
    return result


@router.get("/providers/{provider_id}/availability", response_model=ProviderAvailabilityResponse)
def get_provider_availability(
    provider_id: str,
    start_date: date = Query(...),
    end_date: date = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    if start_date > end_date:
        raise HTTPException(status_code=400, detail="start_date must be before or equal to end_date")
    
    result = core.get_provider_availability(store, provider_id, start_date, end_date)
    if result is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    return result


# Appointment endpoints
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    patient_id: Optional[str] = Query(default=None),
    provider_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="appointment_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_appointments(
        store,
        patient_id=patient_id,
        provider_id=provider_id,
        status=status,
        appointment_type=appointment_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_appointment(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "patient_not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        if result["error"] == "provider_not_found":
            raise HTTPException(status_code=404, detail="Provider not found")
        if result["error"] == "weekend":
            raise HTTPException(status_code=422, detail="Appointments can only be scheduled on weekdays (Monday-Friday)")
        if result["error"] == "max_appointments":
            raise HTTPException(status_code=422, detail="Maximum 3 appointments per patient per day exceeded")
        if result["error"] == "double_booking":
            raise HTTPException(status_code=422, detail="Provider already has an appointment at this time")
    return result


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_appointment(store, appointment_id, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail="Appointment not found")
        if result["error"] == "weekend":
            raise HTTPException(status_code=422, detail="Appointments can only be scheduled on weekdays (Monday-Friday)")
        if result["error"] == "double_booking":
            raise HTTPException(status_code=422, detail="Provider already has an appointment at this time")
        if result["error"] == "cancelled":
            raise HTTPException(status_code=422, detail="Cannot update a cancelled appointment")
    return result


@router.post("/appointments/{appointment_id}/cancel", response_model=AppointmentResponse)
def cancel_appointment(
    appointment_id: str,
    body: AppointmentCancelRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_appointment(store, appointment_id, body.cancellation_reason)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail="Appointment not found")
        if result["error"] == "already_cancelled":
            raise HTTPException(status_code=422, detail="Appointment is already cancelled")
    return result