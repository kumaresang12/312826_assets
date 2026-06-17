from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    ProviderCreate, ProviderUpdate, ProviderResponse, ProviderListResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    AppointmentStatusUpdate,
    MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordResponse, MedicalRecordListResponse,
    DashboardStats, TodaysAppointmentsResponse
)
from src.services import core

router = APIRouter()


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    gender: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patients(store, search=search, status=status, gender=gender,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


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
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_patient(store, patient_id, body)
    if not result:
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
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Provider Routes
@router.get("/providers", response_model=ProviderListResponse)
def list_providers(
    search: Optional[str] = Query(default=None),
    specialty: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_providers(store, search=search, specialty=specialty, status=status,
                              page=page, page_size=page_size)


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
    provider = core.get_provider(store, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider


@router.put("/providers/{provider_id}", response_model=ProviderResponse)
def update_provider(
    provider_id: str,
    body: ProviderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_provider(store, provider_id, body)
    if not result:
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
    if not result:
        raise HTTPException(status_code=404, detail="Provider not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Appointment Routes
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    patient_id: Optional[str] = Query(default=None),
    provider_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="appointment_datetime"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_appointments(store, patient_id=patient_id, provider_id=provider_id,
                                  status=status, date_from=date_from, date_to=date_to,
                                  appointment_type=appointment_type, sort_by=sort_by,
                                  order=order, page=page, page_size=page_size)


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_appointment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    appointment = core.get_appointment(store, appointment_id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str,
    body: AppointmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_appointment(store, appointment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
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


@router.patch("/appointments/{appointment_id}/status", response_model=AppointmentResponse)
def update_appointment_status(
    appointment_id: str,
    body: AppointmentStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_appointment_status(store, appointment_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Medical Record Routes
@router.get("/medical-records", response_model=MedicalRecordListResponse)
def list_medical_records(
    patient_id: Optional[str] = Query(default=None),
    provider_id: Optional[str] = Query(default=None),
    record_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="encounter_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_medical_records(store, patient_id=patient_id, provider_id=provider_id,
                                     record_type=record_type, date_from=date_from,
                                     date_to=date_to, sort_by=sort_by, order=order,
                                     page=page, page_size=page_size)


@router.post("/medical-records", response_model=MedicalRecordResponse, status_code=201)
def create_medical_record(
    body: MedicalRecordCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_medical_record(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def get_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    record = core.get_medical_record(store, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return record


@router.put("/medical-records/{record_id}", response_model=MedicalRecordResponse)
def update_medical_record(
    record_id: str,
    body: MedicalRecordUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_medical_record(store, record_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return result


@router.delete("/medical-records/{record_id}", status_code=204)
def delete_medical_record(
    record_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_medical_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medical record not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/todays-appointments", response_model=TodaysAppointmentsResponse)
def get_todays_appointments(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_todays_appointments(store, limit=limit)