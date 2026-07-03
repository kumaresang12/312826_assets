from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    MedicationCreate, MedicationUpdate, MedicationResponse, MedicationListResponse, MedicationAdminister,
    LabOrderCreate, LabOrderUpdate, LabOrderResponse, LabOrderListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("name"),
    order: Optional[str] = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_patients(
        store, search=search, status=status, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )
    return PatientListResponse(
        items=result["patients"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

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

# Medication endpoints
@router.get("/medications", response_model=MedicationListResponse)
def get_medications(
    search: Optional[str] = Query(None),
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_medications(
        store, search=search, patient_id=patient_id, status=status,
        page=page, page_size=page_size
    )
    return MedicationListResponse(
        items=result["medications"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(
    body: MedicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_medication(store, body)

@router.get("/medications/{id}", response_model=MedicationResponse)
def get_medication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.get_medication(store, id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.put("/medications/{id}", response_model=MedicationResponse)
def update_medication(
    id: str,
    body: MedicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.update_medication(store, id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.post("/medications/{id}/administer", response_model=MedicationResponse, status_code=201)
def administer_medication(
    id: str,
    body: MedicationAdminister,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.administer_medication(store, id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

# Lab Order endpoints
@router.get("/lab-orders", response_model=LabOrderListResponse)
def get_lab_orders(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_lab_orders(
        store, patient_id=patient_id, status=status, priority=priority,
        page=page, page_size=page_size
    )
    return LabOrderListResponse(
        items=result["lab_orders"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/lab-orders", response_model=LabOrderResponse, status_code=201)
def create_lab_order(
    body: LabOrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_lab_order(store, body)

@router.get("/lab-orders/{id}", response_model=LabOrderResponse)
def get_lab_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    lab_order = core.get_lab_order(store, id)
    if not lab_order:
        raise HTTPException(status_code=404, detail="Lab order not found")
    return lab_order

@router.put("/lab-orders/{id}", response_model=LabOrderResponse)
def update_lab_order(
    id: str,
    body: LabOrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    lab_order = core.update_lab_order(store, id, body)
    if not lab_order:
        raise HTTPException(status_code=404, detail="Lab order not found")
    return lab_order

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_users(
        store, search=search, role=role, status=status,
        page=page, page_size=page_size
    )
    return UserListResponse(
        items=result["users"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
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
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user