from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate,
    MedicationRequest, MedicationResponse, MedicationUpdate,
    VitalSignRequest, VitalSignResponse, VitalSignUpdate
)
from src.services import core

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    room: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store=store,
        search=search,
        status=status,
        room=room,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientRequest,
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
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Convert PatientRequest to PatientUpdate for partial updates
    update_data = PatientUpdate(**body.model_dump())
    patient = core.update_patient(store, id, update_data)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Medication endpoints
@router.get("/medications")
def get_medications(
    search: Optional[str] = Query(default=None),
    form: Optional[str] = Query(default=None),
    class_filter: Optional[str] = Query(default=None, alias="class"),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(
        store=store,
        search=search,
        form=form,
        therapeutic_class=class_filter,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(
    body: MedicationRequest,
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
    body: MedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Convert MedicationRequest to MedicationUpdate for partial updates
    update_data = MedicationUpdate(**body.model_dump())
    medication = core.update_medication(store, id, update_data)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

# Vital Sign endpoints
@router.get("/vital-signs")
def get_vital_signs(
    patient_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_vital_signs(
        store=store,
        patient_id=patient_id,
        vital_type=type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/vital-signs", response_model=VitalSignResponse, status_code=201)
def create_vital_sign(
    body: VitalSignRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vital_sign(store, body)

@router.get("/vital-signs/{id}", response_model=VitalSignResponse)
def get_vital_sign(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    vital_sign = core.get_vital_sign(store, id)
    if not vital_sign:
        raise HTTPException(status_code=404, detail="Vital sign not found")
    return vital_sign

@router.put("/vital-signs/{id}", response_model=VitalSignResponse)
def update_vital_sign(
    id: str,
    body: VitalSignRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Convert VitalSignRequest to VitalSignUpdate for partial updates
    update_data = VitalSignUpdate(**body.model_dump())
    vital_sign = core.update_vital_sign(store, id, update_data)
    if not vital_sign:
        raise HTTPException(status_code=404, detail="Vital sign not found")
    return vital_sign

@router.delete("/vital-signs/{id}", status_code=204)
def delete_vital_sign(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_vital_sign(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Vital sign not found")