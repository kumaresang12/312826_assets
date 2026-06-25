from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    DoctorCreate, DoctorUpdate, DoctorResponse, DoctorListResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    AppointmentStatusUpdate, DashboardStats, UpcomingAppointmentsResponse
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
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_patients(
        store,
        search=search,
        status=status,
        gender=gender,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Doctor Routes
@router.get("/doctors", response_model=DoctorListResponse)
def list_doctors(
    search: Optional[str] = Query(default=None),
    specialty: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_doctors(
        store,
        search=search,
        specialty=specialty,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/doctors", response_model=DoctorResponse, status_code=201)
def create_doctor(body: DoctorCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_doctor(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/doctors/{doctor_id}", response_model=DoctorResponse)
def get_doctor(doctor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_doctor(store, doctor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return result


@router.put("/doctors/{doctor_id}", response_model=DoctorResponse)
def update_doctor(doctor_id: str, body: DoctorUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_doctor(store, doctor_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/doctors/{doctor_id}", status_code=204)
def delete_doctor(doctor_id: str, store: dict[str, Any] = Depends(get_store)):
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
    appointment_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_appointments(
        store,
        patient_id=patient_id,
        doctor_id=doctor_id,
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
def create_appointment(body: AppointmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_appointment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/appointments/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(appointment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_appointment(store, appointment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


@router.put("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(appointment_id: str, body: AppointmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_appointment(store, appointment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/appointments/{appointment_id}", status_code=204)
def delete_appointment(appointment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_appointment(store, appointment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


@router.patch("/appointments/{appointment_id}/status", response_model=AppointmentResponse)
def update_appointment_status(appointment_id: str, body: AppointmentStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_appointment_status(store, appointment_id, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/upcoming-appointments", response_model=UpcomingAppointmentsResponse)
def get_upcoming_appointments(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_upcoming_appointments(store, limit)