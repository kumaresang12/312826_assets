from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    TriageAssessmentCreate, TriageAssessmentResponse,
    BedCreate, BedUpdate, BedResponse, BedListResponse, BedAssignRequest,
    MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderResponse, MedicationOrderListResponse,
    AdministerMedicationRequest, DashboardStats
)
from src.services import core

router = APIRouter()


# Patient Endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    triage_level: Optional[int] = Query(default=None, ge=1, le=5),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="arrival_time"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store,
        search=search,
        triage_level=triage_level,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Triage Endpoint
@router.post("/patients/{patient_id}/triage", response_model=TriageAssessmentResponse, status_code=201)
def perform_triage(
    patient_id: str,
    body: TriageAssessmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.perform_triage(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


# Bed Endpoints
@router.get("/beds", response_model=BedListResponse)
def list_beds(
    status: Optional[str] = Query(default=None),
    zone: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_beds(
        store,
        status=status,
        zone=zone,
        page=page,
        page_size=page_size
    )


@router.post("/beds", response_model=BedResponse, status_code=201)
def create_bed(
    body: BedCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_bed(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Bed number already exists")
    return result


@router.get("/beds/{bed_id}", response_model=BedResponse)
def get_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    bed = core.get_bed(store, bed_id)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    return bed


@router.put("/beds/{bed_id}", response_model=BedResponse)
def update_bed(
    bed_id: str,
    body: BedUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    bed = core.update_bed(store, bed_id, body)
    if not bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    return bed


@router.delete("/beds/{bed_id}", status_code=204)
def delete_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete occupied bed")
    return None


@router.post("/beds/{bed_id}/assign", response_model=BedResponse)
def assign_bed(
    bed_id: str,
    body: BedAssignRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.assign_bed(store, bed_id, body.patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed or patient not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Bed not available or patient already assigned")
    return result


@router.post("/beds/{bed_id}/release", response_model=BedResponse)
def release_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.release_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Bed is not occupied")
    return result


# Medication Endpoints
@router.get("/medications", response_model=MedicationOrderListResponse)
def list_medications(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(
        store,
        patient_id=patient_id,
        status=status,
        page=page,
        page_size=page_size
    )


@router.post("/medications", response_model=MedicationOrderResponse, status_code=201)
def create_medication_order(
    body: MedicationOrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_medication_order(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/medications/{medication_id}", response_model=MedicationOrderResponse)
def get_medication_order(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.get_medication_order(store, medication_id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return medication


@router.put("/medications/{medication_id}", response_model=MedicationOrderResponse)
def update_medication_order(
    medication_id: str,
    body: MedicationOrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_medication_order(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication order not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot update administered or cancelled order")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def cancel_medication_order(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_medication_order(store, medication_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return None


@router.post("/medications/{medication_id}/administer", response_model=MedicationOrderResponse)
def administer_medication(
    medication_id: str,
    body: AdministerMedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.administer_medication(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication order not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Medication cannot be administered in current status")
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)