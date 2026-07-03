from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    PatientRequest, PatientResponse,
    MedicationRequest, MedicationResponse,
    AdministrationRequest, AdministrationResponse,
    LabResultRequest, LabResultResponse,
    AuditLogResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patients endpoints
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, body)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    body: PatientRequest,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.update_patient(store, id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

# Medications endpoints
@router.get("/medications")
def get_medications(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(store, search=search, category=category, page=page, page_size=page_size)

@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(
    body: MedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_medication(store, body)

@router.get("/medications/{id}", response_model=MedicationResponse)
def get_medication(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.get_medication(store, id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

@router.put("/medications/{id}", response_model=MedicationResponse)
def update_medication(
    id: str,
    body: MedicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    medication = core.update_medication(store, id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication

# Administrations endpoints
@router.get("/administrations")
def get_administrations(
    patient_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_administrations(
        store,
        patient_id=patient_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.post("/administrations", response_model=AdministrationResponse, status_code=201)
def create_administration(
    body: AdministrationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_administration(store, body)

@router.get("/administrations/{id}", response_model=AdministrationResponse)
def get_administration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    administration = core.get_administration(store, id)
    if not administration:
        raise HTTPException(status_code=404, detail="Administration not found")
    return administration

@router.put("/administrations/{id}", response_model=AdministrationResponse)
def update_administration(
    id: str,
    body: AdministrationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    administration = core.update_administration(store, id, body)
    if not administration:
        raise HTTPException(status_code=404, detail="Administration not found")
    return administration

# Lab Results endpoints
@router.get("/lab-results")
def get_lab_results(
    patient_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_lab_results(
        store,
        patient_id=patient_id,
        test_type=test_type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/lab-results", response_model=LabResultResponse, status_code=201)
def create_lab_result(
    body: LabResultRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_lab_result(store, body)

@router.get("/lab-results/{id}", response_model=LabResultResponse)
def get_lab_result(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    lab_result = core.get_lab_result(store, id)
    if not lab_result:
        raise HTTPException(status_code=404, detail="Lab result not found")
    return lab_result

@router.put("/lab-results/{id}", response_model=LabResultResponse)
def update_lab_result(
    id: str,
    body: LabResultRequest,
    store: dict[str, Any] = Depends(get_store)
):
    lab_result = core.update_lab_result(store, id, body)
    if not lab_result:
        raise HTTPException(status_code=404, detail="Lab result not found")
    return lab_result

# Audit Logs endpoints
@router.get("/audit-logs")
def get_audit_logs(
    action_type: Optional[str] = Query(default=None),
    resource_type: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        action_type=action_type,
        resource_type=resource_type,
        user_id=user_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )