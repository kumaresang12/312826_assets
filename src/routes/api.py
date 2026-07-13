from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse,
    DoctorCreate, DoctorUpdate, DoctorResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse,
    BillCreate, BillUpdate, BillResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(store, search=search, status=status, page=page, page_size=page_size)
    return {
        "patients": result["patients"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
    }

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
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
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.delete("/patients/{id}", status_code=204)
def delete_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_patient(store, id):
        raise HTTPException(status_code=404, detail="Patient not found")
    return Response(status_code=204)

# Doctor endpoints
@router.get("/doctors")
def get_doctors(
    search: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_doctors(store, search=search, department=department, page=page, page_size=page_size)
    return {
        "doctors": result["doctors"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
    }

@router.post("/doctors", response_model=DoctorResponse, status_code=201)
def create_doctor(
    body: DoctorCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_doctor(store, body)

@router.get("/doctors/{id}", response_model=DoctorResponse)
def get_doctor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.get_doctor(store, id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.put("/doctors/{id}", response_model=DoctorResponse)
def update_doctor(
    id: str,
    body: DoctorUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    doctor = core.update_doctor(store, id, body)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    patient_id: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    consultation_type: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store, 
        patient_id=patient_id,
        doctor_id=doctor_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        consultation_type=consultation_type,
        page=page,
        page_size=page_size
    )
    return {
        "appointments": result["appointments"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(
    body: AppointmentCreate,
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
    body: AppointmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_appointment(store, id):
        raise HTTPException(status_code=404, detail="Appointment not found")
    return Response(status_code=204)

# Bill endpoints
@router.get("/bills")
def get_bills(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_bills(
        store,
        patient_id=patient_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "bills": result["bills"],
        "total": result["total"],
        "page": result["page"],
        "page_size": result["page_size"]
    }

@router.post("/bills", response_model=BillResponse, status_code=201)
def create_bill(
    body: BillCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_bill(store, body)

@router.get("/bills/{id}", response_model=BillResponse)
def get_bill(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    bill = core.get_bill(store, id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill

@router.put("/bills/{id}", response_model=BillResponse)
def update_bill(
    id: str,
    body: BillUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    bill = core.update_bill(store, id, body)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill