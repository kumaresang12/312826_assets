from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse, PatientUpdate, PatientListResponse,
    PatientVerificationRequest, PatientVerificationResponse,
    AdmissionRequest, AdmissionResponse, AdmissionUpdate, AdmissionListResponse,
    ClinicalAssessmentRequest, ClinicalAssessmentResponse, ClinicalAssessmentUpdate, ClinicalAssessmentListResponse,
    DischargePlanRequest, DischargePlanResponse, DischargePlanUpdate, DischargePlanListResponse
)
from src.services import core

router = APIRouter()

# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(default=None),
    admission_status: Optional[str] = Query(default=None),
    ward: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store, search=search, admission_status=admission_status, ward=ward,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")

@router.post("/patients/verify", response_model=PatientVerificationResponse)
def verify_patient_identity(body: PatientVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_patient_identity(store, body)

# Admission endpoints
@router.get("/admissions", response_model=AdmissionListResponse)
def get_admissions(
    status: Optional[str] = Query(default=None),
    ward: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="admission_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_admissions(
        store, status=status, ward=ward, patient_id=patient_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/admissions", response_model=AdmissionResponse, status_code=201)
def create_admission(body: AdmissionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_admission(store, body)

@router.get("/admissions/{id}", response_model=AdmissionResponse)
def get_admission(id: str, store: dict[str, Any] = Depends(get_store)):
    admission = core.get_admission(store, id)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

@router.put("/admissions/{id}", response_model=AdmissionResponse)
def update_admission(id: str, body: AdmissionUpdate, store: dict[str, Any] = Depends(get_store)):
    admission = core.update_admission(store, id, body)
    if not admission:
        raise HTTPException(status_code=404, detail="Admission not found")
    return admission

# Clinical Assessment endpoints
@router.get("/clinical-assessments", response_model=ClinicalAssessmentListResponse)
def get_clinical_assessments(
    patient_id: Optional[str] = Query(default=None),
    admission_id: Optional[str] = Query(default=None),
    assessment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clinical_assessments(
        store, patient_id=patient_id, admission_id=admission_id, assessment_type=assessment_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/clinical-assessments", response_model=ClinicalAssessmentResponse, status_code=201)
def create_clinical_assessment(body: ClinicalAssessmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_clinical_assessment(store, body)

@router.get("/clinical-assessments/{id}", response_model=ClinicalAssessmentResponse)
def get_clinical_assessment(id: str, store: dict[str, Any] = Depends(get_store)):
    assessment = core.get_clinical_assessment(store, id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Clinical assessment not found")
    return assessment

@router.put("/clinical-assessments/{id}", response_model=ClinicalAssessmentResponse)
def update_clinical_assessment(id: str, body: ClinicalAssessmentUpdate, store: dict[str, Any] = Depends(get_store)):
    assessment = core.update_clinical_assessment(store, id, body)
    if not assessment:
        raise HTTPException(status_code=404, detail="Clinical assessment not found")
    return assessment

# Discharge Plan endpoints
@router.get("/discharge-plans", response_model=DischargePlanListResponse)
def get_discharge_plans(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_discharge_plans(
        store, patient_id=patient_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/discharge-plans", response_model=DischargePlanResponse, status_code=201)
def create_discharge_plan(body: DischargePlanRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_discharge_plan(store, body)

@router.get("/discharge-plans/{id}", response_model=DischargePlanResponse)
def get_discharge_plan(id: str, store: dict[str, Any] = Depends(get_store)):
    plan = core.get_discharge_plan(store, id)
    if not plan:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return plan

@router.put("/discharge-plans/{id}", response_model=DischargePlanResponse)
def update_discharge_plan(id: str, body: DischargePlanUpdate, store: dict[str, Any] = Depends(get_store)):
    plan = core.update_discharge_plan(store, id, body)
    if not plan:
        raise HTTPException(status_code=404, detail="Discharge plan not found")
    return plan