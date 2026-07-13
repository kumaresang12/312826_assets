from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.schemas import (
    DoctorCreate, DoctorUpdate, DoctorResponse,
    ScheduleCreate, ScheduleUpdate, ScheduleResponse,
    BillCreate, BillUpdate, BillResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Doctor endpoints
@router.get("/doctors")
def get_doctors(
    search: Optional[str] = Query(default=None),
    specialization: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_doctors(store, search, specialization, status, page, page_size)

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

@router.delete("/doctors/{id}", status_code=204)
def delete_doctor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_doctor(store, id):
        raise HTTPException(status_code=404, detail="Doctor not found")

# Schedule endpoints
@router.get("/schedules")
def get_schedules(
    doctor_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_schedules(store, doctor_id, date_from, date_to, status, page, page_size)

@router.post("/schedules", response_model=ScheduleResponse, status_code=201)
def create_schedule(
    body: ScheduleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_schedule(store, body)

@router.get("/schedules/{id}", response_model=ScheduleResponse)
def get_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.get_schedule(store, id)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule

@router.put("/schedules/{id}", response_model=ScheduleResponse)
def update_schedule(
    id: str,
    body: ScheduleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.update_schedule(store, id, body)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule

@router.delete("/schedules/{id}", status_code=204)
def delete_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_schedule(store, id):
        raise HTTPException(status_code=404, detail="Schedule not found")

# Bill endpoints
@router.get("/bills")
def get_bills(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_bills(store, search, status, date_from, date_to, page, page_size)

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

@router.delete("/bills/{id}", status_code=204)
def delete_bill(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_bill(store, id):
        raise HTTPException(status_code=404, detail="Bill not found")