from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse,
    StaffCreate, StaffUpdate, StaffResponse,
    LabResultCreate, LabResultUpdate, LabResultResponse
)
from src.services import core

router = APIRouter()

# Patient Routes
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(store, search=search, status=status, page=page, page_size=page_size)
    return {
        "patients": result["patients"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Appointment Routes
@router.get("/appointments")
def get_appointments(
    patient_id: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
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
        page=page,
        page_size=page_size
    )
    return {
        "appointments": result["appointments"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(id: str, body: AppointmentUpdate, store: dict[str, Any] = Depends(get_store)):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

# Staff Routes
@router.get("/staff")
def get_staff(
    role: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_staff_members(store, role=role, department=department, status=status, page=page, page_size=page_size)
    return {
        "staff": result["staff"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/staff", response_model=StaffResponse, status_code=201)
def create_staff(body: StaffCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_staff_member(store, body)

@router.get("/staff/{id}", response_model=StaffResponse)
def get_staff_member(id: str, store: dict[str, Any] = Depends(get_store)):
    staff = core.get_staff_member(store, id)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return staff

@router.put("/staff/{id}", response_model=StaffResponse)
def update_staff(id: str, body: StaffUpdate, store: dict[str, Any] = Depends(get_store)):
    staff = core.update_staff_member(store, id, body)
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found")
    return staff

# Lab Result Routes
@router.get("/lab-results")
def get_lab_results(
    patient_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_lab_results(
        store,
        patient_id=patient_id,
        test_type=test_type,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )
    return {
        "results": result["results"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/lab-results", response_model=LabResultResponse, status_code=201)
def create_lab_result(body: LabResultCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_lab_result(store, body)

@router.get("/lab-results/{id}", response_model=LabResultResponse)
def get_lab_result(id: str, store: dict[str, Any] = Depends(get_store)):
    lab_result = core.get_lab_result(store, id)
    if not lab_result:
        raise HTTPException(status_code=404, detail="Lab result not found")
    return lab_result

@router.put("/lab-results/{id}", response_model=LabResultResponse)
def update_lab_result(id: str, body: LabResultUpdate, store: dict[str, Any] = Depends(get_store)):
    lab_result = core.update_lab_result(store, id, body)
    if not lab_result:
        raise HTTPException(status_code=404, detail="Lab result not found")
    return lab_result