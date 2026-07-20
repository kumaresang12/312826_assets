from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    CreatePatientRequest, UpdatePatientRequest, Patient, PatientsResponse,
    CreateAppointmentRequest, UpdateAppointmentRequest, Appointment, AppointmentsResponse,
    CreateInvoiceRequest, UpdateInvoiceRequest, Invoice, InvoicesResponse,
    CreateMedicationRequest, UpdateMedicationRequest, Medication, MedicationsResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients", response_model=PatientsResponse)
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search, status, sort_by, order, page, page_size)

@router.post("/patients", response_model=Patient, status_code=status.HTTP_201_CREATED)
def create_patient(
    body: CreatePatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=Patient)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=Patient)
def update_patient(
    id: str,
    body: UpdatePatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.delete("/patients/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_patient(store, id):
        raise HTTPException(status_code=404, detail="Patient not found")

# Appointment endpoints
@router.get("/appointments", response_model=AppointmentsResponse)
def get_appointments(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    sort_by: str = Query("appointment_date"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(store, patient_id, status, date_from, date_to, sort_by, order, page, page_size)

@router.post("/appointments", response_model=Appointment, status_code=status.HTTP_201_CREATED)
def create_appointment(
    body: CreateAppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=Appointment)
def get_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=Appointment)
def update_appointment(
    id: str,
    body: UpdateAppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_appointment(store, id):
        raise HTTPException(status_code=404, detail="Appointment not found")

# Invoice endpoints
@router.get("/invoices", response_model=InvoicesResponse)
def get_invoices(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_invoices(store, patient_id, status, sort_by, order, page, page_size)

@router.post("/invoices", response_model=Invoice, status_code=status.HTTP_201_CREATED)
def create_invoice(
    body: CreateInvoiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_invoice(store, body)

@router.get("/invoices/{id}", response_model=Invoice)
def get_invoice(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.get_invoice(store, id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.put("/invoices/{id}", response_model=Invoice)
def update_invoice(
    id: str,
    body: UpdateInvoiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.update_invoice(store, id, body)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

# Medication endpoints
@router.get("/medications", response_model=MedicationsResponse)
def get_medications(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    low_stock: Optional[bool] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(store, search, category, low_stock, sort_by, order, page, page_size)

@router.post("/medications", response_model=Medication, status_code=status.HTTP_201_CREATED)
def create_medication(
    body: CreateMedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_medication(store, body)

@router.get("/medications/{id}", response_model=Medication)
def get_medication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.get_medication(store, id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.put("/medications/{id}", response_model=Medication)
def update_medication(
    id: str,
    body: UpdateMedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.update_medication(store, id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.delete("/medications/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_medication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_medication(store, id):
        raise HTTPException(status_code=404, detail="Medication not found")