from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate,
    AppointmentRequest, AppointmentResponse, AppointmentUpdate,
    InvoiceRequest, InvoiceResponse, InvoiceUpdate,
    MedicationRequest, MedicationResponse, MedicationUpdate,
    UserRequest, UserResponse, UserUpdate
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = None,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    doctor_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store,
        doctor_id=doctor_id,
        patient_id=patient_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(
    id: str,
    body: AppointmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

# Billing endpoints
@router.get("/billing/invoices")
def get_invoices(
    patient_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_invoices(
        store,
        patient_id=patient_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.post("/billing/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    body: InvoiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_invoice(store, body)

@router.get("/billing/invoices/{id}", response_model=InvoiceResponse)
def get_invoice(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.get_invoice(store, id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.put("/billing/invoices/{id}", response_model=InvoiceResponse)
def update_invoice(
    id: str,
    body: InvoiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.update_invoice(store, id, body)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

# Inventory endpoints
@router.get("/inventory/medications")
def get_medications(
    search: Optional[str] = None,
    category: Optional[str] = None,
    low_stock: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(
        store,
        search=search,
        category=category,
        low_stock=low_stock,
        page=page,
        page_size=page_size
    )

@router.post("/inventory/medications", response_model=MedicationResponse, status_code=201)
def create_medication(
    body: MedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_medication(store, body)

@router.get("/inventory/medications/{id}", response_model=MedicationResponse)
def get_medication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.get_medication(store, id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.put("/inventory/medications/{id}", response_model=MedicationResponse)
def update_medication(
    id: str,
    body: MedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.update_medication(store, id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

# User endpoints
@router.get("/users")
def get_users(
    role: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        role=role,
        status=status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user