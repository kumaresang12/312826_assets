from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    Patient, PatientCreate, PatientUpdate, IdentityVerification,
    Admission, AdmissionCreate, AdmissionUpdate,
    ClinicalAssessment, AssessmentCreate, AssessmentUpdate,
    DischargePlan, DischargePlanCreate, DischargePlanUpdate
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patient endpoints
@router.get("/patients")
def get_patients(
    search: str = Query(default=None),
    status: str = Query(default=None),
    ward: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, ward=ward, page=page, page_size=page_size)

@router.post("/patients", response_model=Patient, status_code=201)
def create_patient(
    body: PatientCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)

@router.get("/patients/{patient_id}", response_model=Patient)
def get_patient(
    patient_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{patient_id}", response_model=Patient)
def update_patient(
    patient_id: str,
    body: PatientUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.post("/patients/{patient_id}/verify")
def verify_patient_identity(
    patient_id: str,
    body: IdentityVerification,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_patient_identity(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result

# Admission endpoints
@router.get("/admissions")
def get_admissions(
    status: str = Query(default=None),
    ward: str = Query(default=None),
    assigned_to: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admissions(store, status=status, ward=ward, assigned_to=assigned_to, page=page, page_size=page_size)

@router.post("/admissions", response_model=Admission, status_code=201)
def create_admission(
    body: AdmissionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_admission(store, body)

@router.get("/admissions/{admission_id}", response_model=Admission)
def get_admission(
    admission_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    admission = core.get_admission(store, admission_id)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

@router.put("/admissions/{admission_id}", response_model=Admission)
def update_admission(
    admission_id: str,
    body: AdmissionUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    admission = core.update_admission(store, admission_id, body)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

# Assessment endpoints
@router.get("/assessments")
def get_assessments(
    admission_id: str = Query(default=None),
    status: str = Query(default=None),
    assessed_by: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assessments(store, admission_id=admission_id, status=status, assessed_by=assessed_by, page=page, page_size=page_size)

@router.post("/assessments", response_model=ClinicalAssessment, status_code=201)
def create_assessment(
    body: AssessmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_assessment(store, body)

@router.get("/assessments/{assessment_id}", response_model=ClinicalAssessment)
def get_assessment(
    assessment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    assessment = core.get_assessment(store, assessment_id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return assessment

@router.put("/assessments/{assessment_id}", response_model=ClinicalAssessment)
def update_assessment(
    assessment_id: str,
    body: AssessmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    assessment = core.update_assessment(store, assessment_id, body)
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return assessment

# Discharge Plan endpoints
@router.get("/discharge-plans")
def get_discharge_plans(
    admission_id: str = Query(default=None),
    status: str = Query(default=None),
    coordinator_id: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_discharge_plans(store, admission_id=admission_id, status=status, coordinator_id=coordinator_id, page=page, page_size=page_size)

@router.post("/discharge-plans", response_model=DischargePlan, status_code=201)
def create_discharge_plan(
    body: DischargePlanCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_discharge_plan(store, body)

@router.get("/discharge-plans/{plan_id}", response_model=DischargePlan)
def get_discharge_plan(
    plan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    plan = core.get_discharge_plan(store, plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return plan

@router.put("/discharge-plans/{plan_id}", response_model=DischargePlan)
def update_discharge_plan(
    plan_id: str,
    body: DischargePlanUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    plan = core.update_discharge_plan(store, plan_id, body)
    if not plan:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return plan