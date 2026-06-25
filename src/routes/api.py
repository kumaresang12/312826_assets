from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    DoctorCreate, DoctorUpdate, DoctorResponse, DoctorListResponse, DoctorAvailabilityResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    InvoiceCreate, InvoiceUpdate, InvoiceResponse, InvoiceListResponse,
    PaymentCreate, PaymentResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Patient Endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Doctor Endpoints
@router.get("/doctors", response_model=DoctorListResponse)
def get_doctors(
    search: Optional[str] = Query(default=None),
    specialization: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(store, search=search, specialization=specialization, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/doctors/{doctor_id}", status_code=204)
def delete_doctor(doctor_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_doctor(store, doctor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Doctor not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.get("/doctors/{doctor_id}/availability", response_model=DoctorAvailabilityResponse)
def get_doctor_availability(
    doctor_id: str,
    date: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_doctor_availability(store, doctor_id, date)
    if result is None:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return result


# Appointment Endpoints
@router.get("/appointments", response_model=AppointmentListResponse)
def get_appointments(
    patient_id: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="appointment_datetime"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store, patient_id=patient_id, doctor_id=doctor_id, status=status,
        date_from=date_from, date_to=date_to, appointment_type=appointment_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_appointment(store, body)
    if isinstance(result, dict) and "error" in result:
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/appointments/{appointment_id}", status_code=204)
def delete_appointment(appointment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_appointment(store, appointment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


@router.post("/appointments/{appointment_id}/check-in", response_model=AppointmentResponse)
def check_in_appointment(appointment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in_appointment(store, appointment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/appointments/{appointment_id}/no-show", response_model=AppointmentResponse)
def mark_no_show(appointment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_no_show(store, appointment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Invoice Endpoints
@router.get("/invoices", response_model=InvoiceListResponse)
def get_invoices(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_invoices(
        store, patient_id=patient_id, status=status,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(body: InvoiceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_invoice(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_invoice(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.put("/invoices/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(invoice_id: str, body: InvoiceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_invoice(store, invoice_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_invoice(store, invoice_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.post("/invoices/{invoice_id}/payments", response_model=PaymentResponse, status_code=201)
def create_payment(invoice_id: str, body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_payment(store, invoice_id, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)