from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    DoctorCreate, DoctorUpdate, DoctorResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentResponse,
    BillCreate, BillUpdate, BillResponse, PaymentCreate
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Doctor endpoints
@router.get("/doctors")
def get_doctors(
    specialization: str = Query(default=None),
    status: str = Query(default=None),
    search: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_doctors(
        store, specialization=specialization, status=status,
        search=search, page=page, page_size=page_size
    )
    return {
        "data": result["doctors"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/doctors", response_model=DoctorResponse, status_code=201)
def create_doctor(body: DoctorCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_doctor(store, body)

@router.get("/doctors/{id}", response_model=DoctorResponse)
def get_doctor(id: str, store: dict[str, Any] = Depends(get_store)):
    doctor = core.get_doctor(store, id)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.put("/doctors/{id}", response_model=DoctorResponse)
def update_doctor(id: str, body: DoctorUpdate, store: dict[str, Any] = Depends(get_store)):
    doctor = core.update_doctor(store, id, body)
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return doctor

@router.delete("/doctors/{id}", status_code=204)
def delete_doctor(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_doctor(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Doctor not found")

# Appointment endpoints
@router.get("/appointments")
def get_appointments(
    doctor_id: str = Query(default=None),
    status: str = Query(default=None),
    date_from: str = Query(default=None),
    date_to: str = Query(default=None),
    search: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_appointments(
        store, doctor_id=doctor_id, status=status,
        date_from=date_from, date_to=date_to,
        search=search, page=page, page_size=page_size
    )
    return {
        "data": result["appointments"],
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

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_appointment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")

# Bill endpoints
@router.get("/bills")
def get_bills(
    status: str = Query(default=None),
    patient_name: str = Query(default=None),
    date_from: str = Query(default=None),
    date_to: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_bills(
        store, status=status, patient_name=patient_name,
        date_from=date_from, date_to=date_to,
        page=page, page_size=page_size
    )
    return {
        "data": result["bills"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/bills", response_model=BillResponse, status_code=201)
def create_bill(body: BillCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_bill(store, body)

@router.get("/bills/{id}", response_model=BillResponse)
def get_bill(id: str, store: dict[str, Any] = Depends(get_store)):
    bill = core.get_bill(store, id)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill

@router.put("/bills/{id}", response_model=BillResponse)
def update_bill(id: str, body: BillUpdate, store: dict[str, Any] = Depends(get_store)):
    bill = core.update_bill(store, id, body)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill

@router.post("/bills/{id}/pay", response_model=BillResponse)
def pay_bill(id: str, body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    bill = core.pay_bill(store, id, body)
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    return bill