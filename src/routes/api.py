from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListResponse,
    InvoiceCreate, InvoiceUpdate, InvoiceResponse, InvoiceListResponse,
    PaymentCreate, PaymentResponse, DashboardStats
)
from src.services import core

router = APIRouter()


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patients(
        store,
        search=search,
        status=status,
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
    success, error = core.delete_patient(store, patient_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        raise HTTPException(status_code=422, detail=error)
    return None


# Appointment Routes
@router.get("/appointments", response_model=AppointmentListResponse)
def list_appointments(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    appointment_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_time"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_appointments(
        store,
        patient_id=patient_id,
        status=status,
        appointment_type=appointment_type,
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
    result, error = core.create_appointment(store, body)
    if error:
        if error == "patient_not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        raise HTTPException(status_code=400, detail=error)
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
    if not result:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return result


@router.delete("/appointments/{appointment_id}", status_code=204)
def delete_appointment(
    appointment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_appointment(store, appointment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return None


# Invoice Routes
@router.get("/invoices", response_model=InvoiceListResponse)
def list_invoices(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="invoice_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_invoices(
        store,
        patient_id=patient_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    body: InvoiceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_invoice(store, body)
    if error:
        if error == "patient_not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        if error == "appointment_not_found":
            raise HTTPException(status_code=404, detail="Appointment not found")
        raise HTTPException(status_code=400, detail=error)
    return result


@router.get("/invoices/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_invoice(store, invoice_id)
    if not result:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.put("/invoices/{invoice_id}", response_model=InvoiceResponse)
def update_invoice(
    invoice_id: str,
    body: InvoiceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_invoice(store, invoice_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result


@router.delete("/invoices/{invoice_id}", status_code=204)
def delete_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success, error = core.delete_invoice(store, invoice_id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return None


# Payment Routes
@router.post("/invoices/{invoice_id}/payments", response_model=PaymentResponse, status_code=201)
def record_payment(
    invoice_id: str,
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.record_payment(store, invoice_id, body)
    if error:
        if error == "invoice_not_found":
            raise HTTPException(status_code=404, detail="Invoice not found")
        raise HTTPException(status_code=422, detail=error)
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)