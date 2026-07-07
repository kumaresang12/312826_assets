from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse,
    ClinicalNoteCreate, ClinicalNoteUpdate, ClinicalNoteResponse,
    ProviderCreate, ProviderUpdate, ProviderResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Patient routes
@router.get("/patients")
def get_patients(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    provider_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store, search=search, status=status, provider_id=provider_id,
        page=page, page_size=page_size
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
    if not core.delete_patient(store, patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")

# Clinical Notes routes
@router.get("/clinical-notes")
def get_clinical_notes(
    patient_id: Optional[str] = Query(None),
    provider_id: Optional[str] = Query(None),
    note_type: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_clinical_notes(
        store, patient_id=patient_id, provider_id=provider_id,
        note_type=note_type, date_from=date_from, date_to=date_to,
        page=page, page_size=page_size
    )

@router.post("/clinical-notes", response_model=ClinicalNoteResponse, status_code=201)
def create_clinical_note(
    body: ClinicalNoteCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_clinical_note(store, body)

@router.get("/clinical-notes/{note_id}", response_model=ClinicalNoteResponse)
def get_clinical_note(
    note_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    note = core.get_clinical_note(store, note_id)
    if not note:
        raise HTTPException(status_code=404, detail="Clinical note not found")
    return note

@router.put("/clinical-notes/{note_id}", response_model=ClinicalNoteResponse)
def update_clinical_note(
    note_id: str,
    body: ClinicalNoteUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    note = core.update_clinical_note(store, note_id, body)
    if not note:
        raise HTTPException(status_code=404, detail="Clinical note not found")
    return note

@router.delete("/clinical-notes/{note_id}", status_code=204)
def delete_clinical_note(
    note_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_clinical_note(store, note_id):
        raise HTTPException(status_code=404, detail="Clinical note not found")

# Provider routes
@router.get("/providers")
def get_providers(
    search: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_providers(
        store, search=search, specialty=specialty, status=status,
        page=page, page_size=page_size
    )

@router.post("/providers", response_model=ProviderResponse, status_code=201)
def create_provider(
    body: ProviderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_provider(store, body)

@router.get("/providers/{provider_id}", response_model=ProviderResponse)
def get_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.get_provider(store, provider_id)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider

@router.put("/providers/{provider_id}", response_model=ProviderResponse)
def update_provider(
    provider_id: str,
    body: ProviderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    provider = core.update_provider(store, provider_id, body)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return provider

@router.delete("/providers/{provider_id}", status_code=204)
def delete_provider(
    provider_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_provider(store, provider_id):
        raise HTTPException(status_code=404, detail="Provider not found")

# Dashboard routes
@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)