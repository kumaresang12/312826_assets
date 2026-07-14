from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CreatePatientRequest, UpdatePatientRequest, PatientResponse, PatientListResponse,
    CreateUserRequest, UpdateUserRequest, UserResponse, UserListResponse,
    LoginRequest, LoginResponse, ValidateDuplicateRequest, ValidateDuplicateResponse,
    HistoryListResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.username, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search, status, sort_by, order, page, page_size)

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: CreatePatientRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: UpdatePatientRequest, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.post("/patients/validate-duplicate", response_model=ValidateDuplicateResponse)
def validate_patient_duplicate(body: ValidateDuplicateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.validate_patient_duplicate(store, body)

@router.get("/patients/{id}/registration-history", response_model=HistoryListResponse)
def get_patient_history(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify patient exists
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return core.get_patient_history(store, id, page, page_size)

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role, status, page, page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")