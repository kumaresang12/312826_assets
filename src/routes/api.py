from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate,
    ObservationRequest, ObservationResponse, ObservationUpdate,
    MedicationOrderRequest, MedicationOrderResponse, MedicationOrderUpdate,
    MedicationOrderStatusUpdate
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patients(
        store, 
        search=search,
        status=status,
        department=department,
        page=page,
        page_size=page_size
    )

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store),
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Observation endpoints
@router.get("/observations")
def get_observations(
    patient_id: Optional[str] = Query(None),
    observation_type: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_observations(
        store,
        patient_id=patient_id,
        observation_type=observation_type,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )

@router.post("/observations", response_model=ObservationResponse, status_code=201)
def create_observation(
    body: ObservationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_observation(store, body)

@router.get("/observations/{id}", response_model=ObservationResponse)
def get_observation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    observation = core.get_observation(store, id)
    if not observation:
        raise HTTPException(status_code=404, detail="Observation not found")
    return observation

@router.put("/observations/{id}", response_model=ObservationResponse)
def update_observation(
    id: str,
    body: ObservationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    observation = core.update_observation(store, id, body)
    if not observation:
        raise HTTPException(status_code=404, detail="Observation not found")
    return observation

@router.delete("/observations/{id}", status_code=204)
def delete_observation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_observation(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Observation not found")

# Medication Order endpoints
@router.get("/medication-orders")
def get_medication_orders(
    patient_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_medication_orders(
        store,
        patient_id=patient_id,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/medication-orders", response_model=MedicationOrderResponse, status_code=201)
def create_medication_order(
    body: MedicationOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_medication_order(store, body)

@router.get("/medication-orders/{id}", response_model=MedicationOrderResponse)
def get_medication_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    order = core.get_medication_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return order

@router.put("/medication-orders/{id}", response_model=MedicationOrderResponse)
def update_medication_order(
    id: str,
    body: MedicationOrderRequest,
    store: dict[str, Any] = Depends(get_store),
):
    order = core.update_medication_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return order

@router.patch("/medication-orders/{id}/status", response_model=MedicationOrderResponse)
def update_medication_order_status(
    id: str,
    body: MedicationOrderStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    order = core.update_medication_order_status(store, id, body.status, body.reason)
    if not order:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return order