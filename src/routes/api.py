from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    Department, Doctor, TimeSlot,
    CreateAppointmentRequest, UpdateAppointmentRequest, AppointmentRequest, AppointmentRequestList,
    Appointment, AppointmentList,
    CreateDoctorSchedule, UpdateDoctorSchedule, DoctorSchedule,
    AnalyticsDashboard
)
from src.services import core

router = APIRouter()

@router.get("/departments", response_model=List[Department])
def get_departments(store: dict[str, Any] = Depends(get_store)):
    return core.get_departments(store)

@router.get("/doctors", response_model=List[Doctor])
def get_doctors(
    department_id: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(store, department_id=department_id)

@router.get("/doctors/{id}/availability", response_model=List[TimeSlot])
def get_doctor_availability(
    id: str,
    date_from: date,
    date_to: date,
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.get_doctor(store, id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return core.get_doctor_availability(store, id, date_from, date_to)

@router.get("/appointment-requests", response_model=AppointmentRequestList)
def get_appointment_requests(
    status: Optional[str] = None,
    department_id: Optional[str] = None,
    doctor_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointment_requests(
        store,
        status=status,
        department_id=department_id,
        doctor_id=doctor_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.post("/appointment-requests", response_model=AppointmentRequest, status_code=201)
def create_appointment_request(
    body: CreateAppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_appointment_request(store, body)

@router.get("/appointment-requests/{id}", response_model=AppointmentRequest)
def get_appointment_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_appointment_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Appointment request not found")
    return request

@router.put("/appointment-requests/{id}", response_model=AppointmentRequest)
def update_appointment_request_status(
    id: str,
    body: UpdateAppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_appointment_request_status(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment request not found")
    return result

@router.get("/appointments", response_model=AppointmentList)
def get_appointments(
    doctor_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store,
        doctor_id=doctor_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.get("/appointments/{id}", response_model=Appointment)
def get_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def cancel_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.cancel_appointment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")

@router.get("/doctor-schedules", response_model=List[DoctorSchedule])
def get_doctor_schedules(
    doctor_id: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctor_schedules(store, doctor_id=doctor_id)

@router.post("/doctor-schedules", response_model=DoctorSchedule, status_code=201)
def create_doctor_schedule(
    body: CreateDoctorSchedule,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_doctor_schedule(store, body)

@router.put("/doctor-schedules/{id}", response_model=DoctorSchedule)
def update_doctor_schedule(
    id: str,
    body: UpdateDoctorSchedule,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_doctor_schedule(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Doctor schedule not found")
    return result

@router.delete("/doctor-schedules/{id}", status_code=204)
def delete_doctor_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_doctor_schedule(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Doctor schedule not found")

@router.get("/analytics/dashboard", response_model=AnalyticsDashboard)
def get_analytics_dashboard(
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    department_id: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_dashboard(
        store,
        date_from=date_from,
        date_to=date_to,
        department_id=department_id
    )