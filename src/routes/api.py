from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    BedCreate, BedUpdate, BedResponse, BedListResponse,
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    MedicationAdministrationCreate, MedicationAdministrationUpdate,
    MedicationAdministrationResponse, MedicationAdministrationListResponse,
    NurseRoundCreate, NurseRoundUpdate, NurseRoundResponse, NurseRoundListResponse,
    DischargePlanCreate, DischargePlanUpdate, DischargePlanResponse, DischargePlanListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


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
    return core.get_beds(store, status=status, ward=ward, is_isolation=is_isolation, page=page, page_size=page_size)


@router.post("/beds", response_model=BedResponse, status_code=201)
def create_bed(body: BedCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bed(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Bed number already exists")
    return result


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
    if result == "invalid_patient":
        raise HTTPException(status_code=400, detail="Patient not found for occupied bed")
    return result


@router.delete("/beds/{bed_id}", status_code=204)
def delete_bed(bed_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_bed(store, bed_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "occupied":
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
    return core.get_patients(store, status=status, search=search, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if result == "mrn_exists":
        raise HTTPException(status_code=400, detail="Medical record number already exists")
    if result == "bed_not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "bed_not_vacant":
        raise HTTPException(status_code=400, detail="Bed is not vacant")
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
    if result == "bed_not_found":
        raise HTTPException(status_code=404, detail="Bed not found")
    if result == "bed_not_vacant":
        raise HTTPException(status_code=400, detail="Bed is not vacant")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Medication Administration Routes
@router.get("/medication-administrations", response_model=MedicationAdministrationListResponse)
def list_medication_administrations(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medication_administrations(
        store, patient_id=patient_id, status=status,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )


@router.post("/medication-administrations", response_model=MedicationAdministrationResponse, status_code=201)
def create_medication_administration(body: MedicationAdministrationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_medication_administration(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/medication-administrations/{administration_id}", response_model=MedicationAdministrationResponse)
def get_medication_administration(administration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_medication_administration(store, administration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication administration not found")
    return result


@router.put("/medication-administrations/{administration_id}", response_model=MedicationAdministrationResponse)
def update_medication_administration(administration_id: str, body: MedicationAdministrationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_medication_administration(store, administration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Medication administration not found")
    return result


@router.delete("/medication-administrations/{administration_id}", status_code=204)
def delete_medication_administration(administration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_medication_administration(store, administration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Medication administration not found")
    return None


# Nurse Round Routes
@router.get("/nurse-rounds", response_model=NurseRoundListResponse)
def list_nurse_rounds(
    patient_id: Optional[str] = Query(default=None),
    nurse_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    has_abnormal_findings: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_nurse_rounds(
        store, patient_id=patient_id, nurse_id=nurse_id,
        date_from=date_from, date_to=date_to,
        has_abnormal_findings=has_abnormal_findings, page=page, page_size=page_size
    )


@router.post("/nurse-rounds", response_model=NurseRoundResponse, status_code=201)
def create_nurse_round(body: NurseRoundCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_nurse_round(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/nurse-rounds/{round_id}", response_model=NurseRoundResponse)
def get_nurse_round(round_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_nurse_round(store, round_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Nurse round not found")
    return result


@router.put("/nurse-rounds/{round_id}", response_model=NurseRoundResponse)
def update_nurse_round(round_id: str, body: NurseRoundUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_nurse_round(store, round_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Nurse round not found")
    return result


@router.delete("/nurse-rounds/{round_id}", status_code=204)
def delete_nurse_round(round_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_nurse_round(store, round_id)
    if not result:
        raise HTTPException(status_code=404, detail="Nurse round not found")
    return None


# Discharge Plan Routes
@router.get("/discharge-plans", response_model=DischargePlanListResponse)
def list_discharge_plans(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_discharge_plans(store, patient_id=patient_id, status=status, page=page, page_size=page_size)


@router.post("/discharge-plans", response_model=DischargePlanResponse, status_code=201)
def create_discharge_plan(body: DischargePlanCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_discharge_plan(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "active_plan_exists":
        raise HTTPException(status_code=400, detail="Patient already has an active discharge plan")
    return result


@router.get("/discharge-plans/{plan_id}", response_model=DischargePlanResponse)
def get_discharge_plan(plan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_discharge_plan(store, plan_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return result


@router.put("/discharge-plans/{plan_id}", response_model=DischargePlanResponse)
def update_discharge_plan(plan_id: str, body: DischargePlanUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_discharge_plan(store, plan_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return result


@router.delete("/discharge-plans/{plan_id}", status_code=204)
def delete_discharge_plan(plan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_discharge_plan(store, plan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return None


# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)