from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    PatientCreateRequest, PatientUpdateRequest, PatientResponse, PatientListResponse,
    ProviderCreateRequest, ProviderUpdateRequest, ProviderResponse, ProviderListResponse,
    AppointmentCreateRequest, AppointmentUpdateRequest, AppointmentResponse, AppointmentListResponse,
    MedicalRecordCreateRequest, MedicalRecordUpdateRequest, MedicalRecordResponse, MedicalRecordListResponse,
    DashboardStatsResponse, TodayAppointmentsResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    insurance_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store,
        search=search,
        status=status,
        insurance_status=insurance_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Provider endpoints
@router.get("/providers", response_model=ProviderListResponse)
def list_providers(
    search: Optional[str] = Query(default=None),
    specialty: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_providers(
        store,
        search=search,
        specialty=specialty,
        status=status,
        page=page,
        page_size=page_size
    )


@router.post("/providers", response_model=ProviderResponse, status_code=201)
def create_provider(
    body: ProviderCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_provider(store, body)


@router.get("/providers/{provider_id}", response_model=ProviderResponse)
def get_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.get_provider(store, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider


@router.put("/providers/{provider_id}", response_model=ProviderResponse)
def update_provider(
    provider_id: str,
    body: ProviderUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.update_provider(store, provider_id, body)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider


@router.delete("/providers/{provider_id}", status_code=204)
def delete_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_provider(store, provider_id)
    if not result:
        raise HTTPException(status_code=404, detail="Provider not found")
    return None


# Appointment endpoints
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    patient_id: Optional[str] = Query(default=None),
    provider_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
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
    body: AppointmentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_appointment(store, body)


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.get_appointment(store, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str,
    body: AppointmentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, appointment_id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.delete("/appointments/{appointment_id}", status_code=204)
def cancel_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_appointment(store, appointment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


# Medical Record endpoints
@router.get("/medical-records", response_model=MedicalRecordListResponse)
def list_medical_records(
    patient_id: Optional[str] = Query(default=None),
    provider_id: Optional[str] = Query(default=None),
    record_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medical_records(
        store,
        patient_id=patient_id,
        provider_id=provider_id,
        record_type=record_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
def create_medical_record(
    body: MedicalRecordCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_medical_record(store, body)


@router.get("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def get_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_medical_record(store, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record


@router.put("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def update_medical_record(
    record_id: str,
    body: MedicalRecordUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_medical_record(store, record_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record


@router.delete("/medical-records/{record_id}", status_code=204)
def delete_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_medical_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/today-appointments", response_model=TodayAppointmentsResponse)
def get_today_appointments(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_today_appointments(store, limit=limit)