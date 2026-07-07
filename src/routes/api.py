from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse,
    EncounterCreate, EncounterUpdate, EncounterResponse,
    OrderCreate, OrderUpdate, OrderResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, page=page, page_size=page_size)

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

@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")

# Encounter endpoints
@router.get("/encounters")
def get_encounters(
    patient_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_encounters(
        store, patient_id=patient_id, type=type, status=status, page=page, page_size=page_size
    )

@router.post("/encounters", response_model=EncounterResponse, status_code=201)
def create_encounter(body: EncounterCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_encounter(store, body)

@router.get("/encounters/{id}", response_model=EncounterResponse)
def get_encounter(id: str, store: dict[str, Any] = Depends(get_store)):
    encounter = core.get_encounter(store, id)
    if not encounter:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return encounter

@router.put("/encounters/{id}", response_model=EncounterResponse)
def update_encounter(id: str, body: EncounterUpdate, store: dict[str, Any] = Depends(get_store)):
    encounter = core.update_encounter(store, id, body)
    if not encounter:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return encounter

# Order endpoints
@router.get("/orders")
def get_orders(
    patient_id: Optional[str] = Query(None),
    encounter_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, patient_id=patient_id, encounter_id=encounter_id, 
        type=type, status=status, page=page, page_size=page_size
    )

@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: OrderCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_order(store, body)

@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(id: str, body: OrderUpdate, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order