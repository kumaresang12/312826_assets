from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    EncounterCreate, EncounterUpdate, EncounterResponse, EncounterListResponse,
    PrescriptionCreate, PrescriptionUpdate, PrescriptionResponse, PrescriptionListResponse,
    EncounterPrescriptionListResponse, DashboardStats, AuditLogResponse, AuditLogListResponse
)
from src.services import core

router = APIRouter()


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    gender: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_patients(store, search=search, gender=gender, status=status,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


@router.get("/patients/{patient_id}/encounters", response_model=EncounterListResponse)
def list_patient_encounters(
    patient_id: str,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return core.list_patient_encounters(store, patient_id, status=status, page=page, page_size=page_size)


# Encounter Routes
@router.get("/encounters", response_model=EncounterListResponse)
def list_encounters(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="encounter_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_encounters(store, search=search, status=status, date_from=date_from,
                                date_to=date_to, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/encounters", response_model=EncounterResponse, status_code=201)
def create_encounter(body: EncounterCreate, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, body.patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    result = core.create_encounter(store, body)
    return result


@router.get("/encounters/{encounter_id}", response_model=EncounterResponse)
def get_encounter(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_encounter(store, encounter_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return result


@router.put("/encounters/{encounter_id}", response_model=EncounterResponse)
def update_encounter(encounter_id: str, body: EncounterUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_encounter(store, encounter_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Encounter not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/encounters/{encounter_id}", status_code=204)
def delete_encounter(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_encounter(store, encounter_id)
    if not success:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return None


@router.get("/encounters/{encounter_id}/prescriptions", response_model=EncounterPrescriptionListResponse)
def list_encounter_prescriptions(encounter_id: str, store: dict[str, Any] = Depends(get_store)):
    encounter = core.get_encounter(store, encounter_id)
    if encounter is None:
        raise HTTPException(status_code=404, detail="Encounter not found")
    return core.list_encounter_prescriptions(store, encounter_id)


# Prescription Routes
@router.get("/prescriptions", response_model=PrescriptionListResponse)
def list_prescriptions(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="prescribed_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_prescriptions(store, search=search, status=status, date_from=date_from,
                                   date_to=date_to, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/prescriptions", response_model=PrescriptionResponse, status_code=201)
def create_prescription(body: PrescriptionCreate, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, body.patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    encounter = core.get_encounter(store, body.encounter_id)
    if encounter is None:
        raise HTTPException(status_code=404, detail="Encounter not found")
    if encounter["patient_id"] != body.patient_id:
        raise HTTPException(status_code=422, detail="Encounter does not belong to the specified patient")
    result = core.create_prescription(store, body)
    return result


@router.get("/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(prescription_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_prescription(store, prescription_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return result


@router.put("/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def update_prescription(prescription_id: str, body: PrescriptionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_prescription(store, prescription_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Prescription not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/prescriptions/{prescription_id}", status_code=204)
def delete_prescription(prescription_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_prescription(store, prescription_id)
    if not success:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Audit Log Routes
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    search: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(store, search=search, action=action, entity_type=entity_type,
                                date_from=date_from, date_to=date_to, sort_by=sort_by,
                                order=order, page=page, page_size=page_size)