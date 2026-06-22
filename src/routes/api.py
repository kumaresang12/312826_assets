from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    ProviderCreate, ProviderUpdate, ProviderResponse, ProviderListResponse,
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    ProviderAvailabilityResponse, CancelAppointmentRequest, RescheduleAppointmentRequest,
    DashboardStats, TodaysAppointmentsResponse
)
from src.services import core

router = APIRouter()


# Provider Routes
@router.get("/providers", response_model=ProviderListResponse)
def list_providers(
    search: Optional[str] = Query(default=None),
    specialization: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_providers(
        store,
        search=search,
        specialization=specialization,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/providers", response_model=ProviderResponse, status_code=201)
def create_provider(
    body: ProviderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_provider(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/providers/{provider_id}", response_model=ProviderResponse)
def get_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_provider(store, provider_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    return result


@router.put("/providers/{provider_id}", response_model=ProviderResponse)
def update_provider(
    provider_id: str,
    body: ProviderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_provider(store, provider_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/providers/{provider_id}", status_code=204)
def delete_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_provider(store, provider_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.get("/providers/{provider_id}/availability", response_model=ProviderAvailabilityResponse)
def get_provider_availability(
    provider_id: str,
    start_date: date = Query(...),
    end_date: date = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_provider_availability(store, provider_id, start_date, end_date)
    if result is None:
        raise HTTPException(status_code=404, detail="Provider not found")
    return result


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patients(
        store,
        search=search,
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
    result = core.create_patient(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_patient(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Appointment Routes
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    provider_id: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="appointment_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_appointments(
        store,
        provider_id=provider_id,
        patient_id=patient_id,
        status=status,
        appointment_type=appointment_type,
        start_date=start_date,
        end_date=end_date,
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
    result = core.create_appointment(store, body)
    if result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_appointment(store, appointment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str,
    body: AppointmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_appointment(store, appointment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/appointments/{appointment_id}", status_code=204)
def delete_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_appointment(store, appointment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


@router.post("/appointments/{appointment_id}/cancel", response_model=AppointmentResponse)
def cancel_appointment(
    appointment_id: str,
    body: CancelAppointmentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_appointment(store, appointment_id, body.cancellation_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/appointments/{appointment_id}/reschedule", response_model=AppointmentResponse)
def reschedule_appointment(
    appointment_id: str,
    body: RescheduleAppointmentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reschedule_appointment(
        store, appointment_id, body.appointment_date, body.start_time, body.end_time
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, start_date, end_date)


@router.get("/dashboard/todays-appointments", response_model=TodaysAppointmentsResponse)
def get_todays_appointments(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_todays_appointments(store)