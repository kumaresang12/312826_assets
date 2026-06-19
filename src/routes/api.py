from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    SessionCreateRequest, SessionUpdateRequest, SessionResponse, SessionListResponse,
    AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    GeofenceCreateRequest, GeofenceUpdateRequest, GeofenceResponse, GeofenceListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, status=status, search=search, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Session endpoints
@router.get("/sessions", response_model=SessionListResponse)
def list_sessions(
    teacher_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sessions(store, teacher_id=teacher_id, status=status, date_from=date_from, date_to=date_to, page=page, page_size=page_size)


@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(body: SessionCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_session(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return result


@router.get("/sessions/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return result


@router.put("/sessions/{session_id}", response_model=SessionResponse)
def update_session(session_id: str, body: SessionUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_session(store, session_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return result


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_session(store, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return None


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    session_id: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    verification_method: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store,
        session_id=session_id,
        user_id=user_id,
        status=status,
        verification_method=verification_method,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def mark_attendance(body: AttendanceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_attendance(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


# Geofence endpoints
@router.get("/geofences", response_model=GeofenceListResponse)
def list_geofences(
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_geofences(store, is_active=is_active, page=page, page_size=page_size)


@router.post("/geofences", response_model=GeofenceResponse, status_code=201)
def create_geofence(body: GeofenceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_geofence(store, body)


@router.get("/geofences/{geofence_id}", response_model=GeofenceResponse)
def get_geofence(geofence_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_geofence(store, geofence_id)
    if not result:
        raise HTTPException(status_code=404, detail="Geofence not found")
    return result


@router.put("/geofences/{geofence_id}", response_model=GeofenceResponse)
def update_geofence(geofence_id: str, body: GeofenceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_geofence(store, geofence_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Geofence not found")
    return result


@router.delete("/geofences/{geofence_id}", status_code=204)
def delete_geofence(geofence_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_geofence(store, geofence_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Geofence not found")
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    user_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, user_id=user_id, date_from=date_from, date_to=date_to)