from typing import Any, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    BedCreate, BedUpdate, BedResponse, BedStatsResponse,
    PatientCreate, PatientUpdate, PatientResponse,
    MedicationCreate, MedicationUpdate, MedicationAdminister, MedicationResponse,
    RoundCreate, RoundUpdate, RoundResponse,
    DischargeCreate, DischargeUpdate, DischargeResponse,
    PaginatedBedResponse, PaginatedPatientResponse,
    PaginatedMedicationResponse, PaginatedRoundResponse, PaginatedDischargeResponse
)
from src.services import core

router = APIRouter()


# Bed Routes
@router.get("/beds", response_model=PaginatedBedResponse)
def list_beds(
    status: Optional[str] = Query(default=None),
    ward: Optional[str] = Query(default=None, max_length=100),
    is_isolation: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_beds(store, status=status, ward=ward, is_isolation=is_isolation, page=page, page_size=page_size)


@router.post("/beds", response_model=BedResponse, status_code=201)
def create_bed(
    body: BedCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_bed(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Bed number already exists")
    return result


@router.get("/beds/stats", response_model=BedStatsResponse)
def get_bed_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_bed_stats(store)


@router.get("/beds/{bed_id}", response_model=BedResponse)
def get_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    return result


@router.put("/beds/{bed_id}", response_model=BedResponse)
def update_bed(
    bed_id: str,
    body: BedUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_bed(store, bed_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/beds/{bed_id}", status_code=204)
def delete_bed(
    bed_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "has_patient":
        raise HTTPException(status_code=422, detail="Cannot delete bed with assigned patient")
    return None


# Patient Routes
@router.get("/patients", response_model=PaginatedPatientResponse)
def list_patients(
    search: Optional[str] = Query(default=None, max_length=200),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_patients(store, search=search, status=status, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_patient(store, body)
    if result == "mrn_exists":
        raise HTTPException(status_code=422, detail="Medical record number already exists")
    if result == "bed_not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "bed_not_vacant":
        raise HTTPException(status_code=422, detail="Bed is not vacant")
    return result


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_patient(store, patient_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "bed_not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "bed_not_vacant":
        raise HTTPException(status_code=422, detail="Bed is not vacant")
    return result


# Medication Routes
@router.get("/medications", response_model=PaginatedMedicationResponse)
def list_medications(
    search: Optional[str] = Query(default=None, max_length=200),
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_medications(store, search=search, patient_id=patient_id, status=status, page=page, page_size=page_size)


@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(
    body: MedicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_medication(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/medications/{medication_id}", response_model=MedicationResponse)
def get_medication(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_medication(store, medication_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.put("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication(
    medication_id: str,
    body: MedicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_medication(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication(
    medication_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_medication(store, medication_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication not found")
    return None


@router.post("/medications/{medication_id}/administer", response_model=MedicationResponse)
def administer_medication(
    medication_id: str,
    body: MedicationAdminister,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.administer_medication(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    if result == "already_administered":
        raise HTTPException(status_code=422, detail="Medication already administered")
    if result == "held":
        raise HTTPException(status_code=422, detail="Medication is held and cannot be administered")
    return result


# Round Routes
@router.get("/rounds", response_model=PaginatedRoundResponse)
def list_rounds(
    patient_id: Optional[str] = Query(default=None),
    nurse_name: Optional[str] = Query(default=None, max_length=200),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_rounds(store, patient_id=patient_id, nurse_name=nurse_name, date_from=date_from, date_to=date_to, page=page, page_size=page_size)


@router.post("/rounds", response_model=RoundResponse, status_code=201)
def create_round(
    body: RoundCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_round(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/rounds/{round_id}", response_model=RoundResponse)
def get_round(
    round_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_round(store, round_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Round not found")
    return result


@router.put("/rounds/{round_id}", response_model=RoundResponse)
def update_round(
    round_id: str,
    body: RoundUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_round(store, round_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Round not found")
    return result


@router.delete("/rounds/{round_id}", status_code=204)
def delete_round(
    round_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_round(store, round_id)
    if not result:
        raise HTTPException(status_code=404, detail="Round not found")
    return None


# Discharge Routes
@router.get("/discharges", response_model=PaginatedDischargeResponse)
def list_discharges(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_discharges(store, patient_id=patient_id, status=status, page=page, page_size=page_size)


@router.post("/discharges", response_model=DischargeResponse, status_code=201)
def create_discharge(
    body: DischargeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_discharge(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "discharge_exists":
        raise HTTPException(status_code=422, detail="Discharge plan already exists for this patient")
    return result


@router.get("/discharges/{discharge_id}", response_model=DischargeResponse)
def get_discharge(
    discharge_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_discharge(store, discharge_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge not found")
    return result


@router.put("/discharges/{discharge_id}", response_model=DischargeResponse)
def update_discharge(
    discharge_id: str,
    body: DischargeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_discharge(store, discharge_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge not found")
    return result


@router.delete("/discharges/{discharge_id}", status_code=204)
def delete_discharge(
    discharge_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_discharge(store, discharge_id)
    if not result:
        raise HTTPException(status_code=404, detail="Discharge not found")
    return None


@router.post("/discharges/{discharge_id}/complete", response_model=DischargeResponse)
def complete_discharge(
    discharge_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.complete_discharge(store, discharge_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge not found")
    if result == "not_ready":
        raise HTTPException(status_code=422, detail="Medication reconciliation and insurance must be cleared before completing discharge")
    return result