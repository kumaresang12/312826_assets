from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, StudentCreateRequest, StudentUpdateRequest,
    StudentResponse, StudentListResponse, CheckinCreateRequest, CheckinResponse,
    CheckinListResponse, DashboardStatsResponse, CurrentStatusItem
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/login", response_model=LoginResponse)
def login_student(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_student(store, body.student_id, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, status, sort_by, order, page, page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

@router.get("/checkins", response_model=CheckinListResponse)
def get_checkins(
    student_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="checkin_time"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_checkins(store, student_id, date_from, date_to, status, sort_by, order, page, page_size)

@router.post("/checkins", response_model=CheckinResponse, status_code=201)
def create_checkin(body: CheckinCreateRequest, store: dict[str, Any] = Depends(get_store)):
    checkin = core.create_checkin(store, body.student_id, body.location)
    if not checkin:
        raise HTTPException(status_code=422, detail="Student not found or already checked in")
    return checkin

@router.put("/checkins/{id}/checkout", response_model=CheckinResponse)
def checkout_student(id: str, store: dict[str, Any] = Depends(get_store)):
    checkin = core.checkout_student(store, id)
    if not checkin:
        raise HTTPException(status_code=404, detail="Checkin not found or already checked out")
    return checkin

@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date)

@router.get("/students/current-status", response_model=List[CurrentStatusItem])
def get_current_status(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_status(store)