from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    BedCreate, BedUpdate, BedResponse, BedListResponse, BedStats,
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    MedicationCreate, MedicationUpdate, MedicationResponse, MedicationListResponse,
    RoundCreate, RoundUpdate, RoundResponse, RoundListResponse,
    DischargeCreate, DischargeUpdate, DischargeResponse, DischargeListResponse
)
from src.services import core

router = APIRouter()


# Bed Routes
@router.get("/beds", response_model=BedListResponse)
def list_beds(
    status: Optional[str] = Query(default=None),
    ward: Optional[str] = Query(default=None, max_length=100),
    is_isolation: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_beds(store, status=status, ward=ward, is_isolation=is_isolation, page=page, page_size=page_size)


@router.post("/beds", response_model=BedResponse, status_code=201)
def create_bed(body: BedCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bed(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Bed number already exists")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/beds/stats", response_model=BedStats)
def get_bed_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_bed_stats(store)


@router.get("/beds/{bed_id}", response_model=BedResponse)
def get_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    return result


@router.put("/beds/{bed_id}", response_model=BedResponse)
def update_bed(bed_id: str, body: BedUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_bed(store, bed_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/beds/{bed_id}", status_code=204)
def delete_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Cannot delete occupied bed")
    return None


# Patient Routes
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_patients(store, status=status, search=search, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if isinstance(result, dict) and result.get("error"):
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
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Medication Routes
@router.get("/medications", response_model=MedicationListResponse)
def list_medications(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_medications(store, patient_id=patient_id, status=status, date_filter=date, page=page, page_size=page_size)


@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(body: MedicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_medication(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/medications/{medication_id}", response_model=MedicationResponse)
def get_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication(store, medication_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.put("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication(medication_id: str, body: MedicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication(store, medication_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    return result


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_medication(store, medication_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Can only cancel scheduled medications")
    return None


# Round Routes
@router.get("/rounds", response_model=RoundListResponse)
def list_rounds(
    patient_id: Optional[str] = Query(default=None),
    nurse_id: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    has_alerts: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_rounds(store, patient_id=patient_id, nurse_id=nurse_id, date_filter=date, has_alerts=has_alerts, page=page, page_size=page_size)


@router.post("/rounds", response_model=RoundResponse, status_code=201)
def create_round(body: RoundCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_round(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/rounds/{round_id}", response_model=RoundResponse)
def get_round(round_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_round(store, round_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Round not found")
    return result


@router.put("/rounds/{round_id}", response_model=RoundResponse)
def update_round(round_id: str, body: RoundUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_round(store, round_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Round not found")
    return result


@router.delete("/rounds/{round_id}", status_code=204)
def delete_round(round_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_round(store, round_id)
    if not result:
        raise HTTPException(status_code=404, detail="Round not found")
    return None


# Discharge Routes
@router.get("/discharges", response_model=DischargeListResponse)
def list_discharges(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_discharges(store, patient_id=patient_id, status=status, page=page, page_size=page_size)


@router.post("/discharges", response_model=DischargeResponse, status_code=201)
def create_discharge(body: DischargeCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_discharge(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/discharges/{discharge_id}", response_model=DischargeResponse)
def get_discharge(discharge_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_discharge(store, discharge_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge not found")
    return result


@router.put("/discharges/{discharge_id}", response_model=DischargeResponse)
def update_discharge(discharge_id: str, body: DischargeUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_discharge(store, discharge_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/discharges/{discharge_id}", status_code=204)
def delete_discharge(discharge_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_discharge(store, discharge_id)
    if not result:
        raise HTTPException(status_code=404, detail="Discharge not found")
    return None