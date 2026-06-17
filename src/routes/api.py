from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse, TriageUpdate,
    BedCreate, BedUpdate, BedResponse, BedListResponse, BedAssignRequest,
    MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderResponse, MedicationListResponse, AdministerMedicationRequest,
    HandoffCreate, HandoffUpdate, HandoffResponse, HandoffListResponse,
    DashboardStats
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
    return core.get_patients(store, search=search, triage_level=triage_level, status=status,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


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
    return None


@router.put("/patients/{patient_id}/triage", response_model=PatientResponse)
def update_patient_triage(patient_id: str, body: TriageUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient_triage(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


# Bed Endpoints
@router.get("/beds", response_model=BedListResponse)
def list_beds(
    status: Optional[str] = Query(default=None),
    bed_type: Optional[str] = Query(default=None),
    zone: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_beds(store, status=status, bed_type=bed_type, zone=zone, page=page, page_size=page_size)


@router.post("/beds", response_model=BedResponse, status_code=201)
def create_bed(body: BedCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bed(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Bed number already exists")
    return result


@router.get("/beds/{bed_id}", response_model=BedResponse)
def get_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_bed(store, bed_id)
    if not result:
        raise HTTPException(status_code=404, detail="Bed not found")
    return result


@router.put("/beds/{bed_id}", response_model=BedResponse)
def update_bed(bed_id: str, body: BedUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_bed(store, bed_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Bed not found")
    return result


@router.delete("/beds/{bed_id}", status_code=204)
def delete_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_bed(store, bed_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "occupied":
        raise HTTPException(status_code=422, detail="Cannot delete occupied bed")
    return None


@router.post("/beds/{bed_id}/assign", response_model=BedResponse)
def assign_patient_to_bed(bed_id: str, body: BedAssignRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_patient_to_bed(store, bed_id, body.patient_id)
    if result == "bed_not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "bed_not_available":
        raise HTTPException(status_code=422, detail="Bed is not available")
    if result == "patient_already_assigned":
        raise HTTPException(status_code=422, detail="Patient is already assigned to a bed")
    return result


@router.post("/beds/{bed_id}/release", response_model=BedResponse)
def release_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.release_bed(store, bed_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "not_occupied":
        raise HTTPException(status_code=422, detail="Bed is not occupied")
    return result


# Medication Endpoints
@router.get("/medications", response_model=MedicationListResponse)
def list_medications(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medication_orders(store, patient_id=patient_id, status=status, search=search, page=page, page_size=page_size)


@router.post("/medications", response_model=MedicationOrderResponse, status_code=201)
def create_medication_order(body: MedicationOrderCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_medication_order(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/medications/{medication_id}", response_model=MedicationOrderResponse)
def get_medication_order(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication_order(store, medication_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return result


@router.put("/medications/{medication_id}", response_model=MedicationOrderResponse)
def update_medication_order(medication_id: str, body: MedicationOrderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication_order(store, medication_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication_order(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_medication_order(store, medication_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication order not found")
    return None


@router.post("/medications/{medication_id}/administer", response_model=MedicationOrderResponse)
def administer_medication(medication_id: str, body: AdministerMedicationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.administer_medication(store, medication_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Medication order not found")
    if result == "already_administered":
        raise HTTPException(status_code=422, detail="Medication has already been administered")
    if result == "cancelled":
        raise HTTPException(status_code=422, detail="Medication order has been cancelled")
    return result


# Handoff Endpoints
@router.get("/handoffs", response_model=HandoffListResponse)
def list_handoffs(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_handoffs(store, patient_id=patient_id, status=status, page=page, page_size=page_size)


@router.post("/handoffs", response_model=HandoffResponse, status_code=201)
def create_handoff(body: HandoffCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_handoff(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/handoffs/{handoff_id}", response_model=HandoffResponse)
def get_handoff(handoff_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_handoff(store, handoff_id)
    if not result:
        raise HTTPException(status_code=404, detail="Handoff not found")
    return result


@router.put("/handoffs/{handoff_id}", response_model=HandoffResponse)
def update_handoff(handoff_id: str, body: HandoffUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_handoff(store, handoff_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Handoff not found")
    if result == "not_pending":
        raise HTTPException(status_code=422, detail="Only pending handoffs can be updated")
    return result


@router.post("/handoffs/{handoff_id}/acknowledge", response_model=HandoffResponse)
def acknowledge_handoff(handoff_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.acknowledge_handoff(store, handoff_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Handoff not found")
    if result == "already_acknowledged":
        raise HTTPException(status_code=422, detail="Handoff has already been acknowledged")
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)