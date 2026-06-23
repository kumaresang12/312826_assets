from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    AllergyCreate, AllergyResponse, AllergyListResponse,
    EncounterCreate, EncounterUpdate, EncounterResponse, EncounterListResponse,
    VitalSignsCreate, VitalSignsResponse, VitalSignsListResponse,
    MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderResponse, MedicationOrderListResponse,
    MedicationVerification, DashboardStats
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patients(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return Response(status_code=204)


# Patient Allergies
@router.get("/patients/{patient_id}/allergies", response_model=AllergyListResponse)
def list_patient_allergies(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return core.get_patient_allergies(store, patient_id)


@router.post("/patients/{patient_id}/allergies", response_model=AllergyResponse, status_code=201)
def create_patient_allergy(patient_id: str, body: AllergyCreate, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return core.create_allergy(store, patient_id, body)


@router.delete("/allergies/{allergy_id}", status_code=204)
def delete_allergy(allergy_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_allergy(store, allergy_id)
    if not success:
        raise HTTPException(status_code=404, detail="Allergy not found")
    return Response(status_code=204)


# Encounter endpoints
@router.get("/encounters", response_model=EncounterListResponse)
def list_encounters(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    encounter_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="encounter_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_encounters(store, patient_id=patient_id, status=status, encounter_type=encounter_type, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/encounters", response_model=EncounterResponse, status_code=201)
def create_encounter(body: EncounterCreate, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, body.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return core.create_encounter(store, body)


@router.get("/encounters/{encounter_id}", response_model=EncounterResponse)
def get_encounter(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_encounter(store, encounter_id)
    if not result:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return result


@router.put("/encounters/{encounter_id}", response_model=EncounterResponse)
def update_encounter(encounter_id: str, body: EncounterUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_encounter(store, encounter_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return result


@router.delete("/encounters/{encounter_id}", status_code=204)
def delete_encounter(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_encounter(store, encounter_id)
    if not success:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return Response(status_code=204)


# Vital Signs
@router.get("/encounters/{encounter_id}/vital-signs", response_model=VitalSignsListResponse)
def list_encounter_vital_signs(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    encounter = core.get_encounter(store, encounter_id)
    if not encounter:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return core.get_encounter_vital_signs(store, encounter_id)


@router.post("/encounters/{encounter_id}/vital-signs", response_model=VitalSignsResponse, status_code=201)
def create_vital_signs(encounter_id: str, body: VitalSignsCreate, store: dict[str, Any] = Depends(get_store)):
    encounter = core.get_encounter(store, encounter_id)
    if not encounter:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return core.create_vital_signs(store, encounter_id, body)


# Medication Orders
@router.get("/medication-orders", response_model=MedicationOrderListResponse)
def list_medication_orders(
    patient_id: Optional[str] = Query(default=None),
    encounter_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="order_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_medication_orders(store, patient_id=patient_id, encounter_id=encounter_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/medication-orders", response_model=MedicationOrderResponse, status_code=201)
def create_medication_order(body: MedicationOrderCreate, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, body.patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    encounter = core.get_encounter(store, body.encounter_id)
    if not encounter:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return core.create_medication_order(store, body)


@router.get("/medication-orders/{order_id}", response_model=MedicationOrderResponse)
def get_medication_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication_order(store, order_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return result


@router.put("/medication-orders/{order_id}", response_model=MedicationOrderResponse)
def update_medication_order(order_id: str, body: MedicationOrderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication_order(store, order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return result


@router.delete("/medication-orders/{order_id}", status_code=204)
def delete_medication_order(order_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_medication_order(store, order_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return Response(status_code=204)


@router.post("/medication-orders/{order_id}/verify", response_model=MedicationOrderResponse)
def verify_medication_order(order_id: str, body: MedicationVerification, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_medication_order(store, order_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)