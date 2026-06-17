from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    TriageUpdate,
    BedCreate, BedUpdate, BedResponse, BedListResponse, BedAssignRequest,
    MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderResponse,
    MedicationOrderListResponse, MedicationAdministerRequest,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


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
    return core.list_patients(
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
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


@router.put("/patients/{patient_id}/triage", response_model=PatientResponse)
def update_triage(
    patient_id: str,
    body: TriageUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_triage(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


# Bed Endpoints
@router.get("/beds", response_model=BedListResponse)
def list_beds(
    status: Optional[str] = Query(default=None),
    zone: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_beds(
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
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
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
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "occupied":
        raise HTTPException(status_code=422, detail="Cannot delete occupied bed")
    return None


@router.post("/beds/{bed_id}/assign", response_model=BedResponse)
def assign_bed(
    bed_id: str,
    body: BedAssignRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.assign_bed(store, bed_id, body.patient_id)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "bed_not_found":
            raise HTTPException(status_code=404, detail="Bed not found")
        if result["error"] == "patient_not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/beds/{bed_id}/release", response_model=BedResponse)
def release_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.release_bed(store, bed_id)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "bed_not_found":
            raise HTTPException(status_code=404, detail="Bed not found")
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Medication Order Endpoints
@router.get("/medications", response_model=MedicationOrderListResponse)
def list_medications(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_medications(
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
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "patient_not_found":
            raise HTTPException(status_code=404, detail="Patient not found")
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/medications/{medication_id}", response_model=MedicationOrderResponse)
def get_medication_order(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.get_medication_order(store, medication_id)
    if not order:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return order


@router.put("/medications/{medication_id}", response_model=MedicationOrderResponse)
def update_medication_order(
    medication_id: str,
    body: MedicationOrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.update_medication_order(store, medication_id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return order


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication_order(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_medication_order(store, medication_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return None


@router.post("/medications/{medication_id}/administer", response_model=MedicationOrderResponse)
def administer_medication(
    medication_id: str,
    body: MedicationAdministerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.administer_medication(store, medication_id, body.administered_by, body.notes)
    if isinstance(result, dict) and result.get("error"):
        if result["error"] == "order_not_found":
            raise HTTPException(status_code=404, detail="Medication order not found")
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)