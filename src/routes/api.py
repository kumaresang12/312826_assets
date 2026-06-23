from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientSummary,
    ConsultationCreate, ConsultationUpdate, ConsultationResponse,
    VitalsCreate, VitalsResponse,
    PrescriptionCreate, PrescriptionUpdate, PrescriptionResponse,
    MedicationCreate, MedicationUpdate, MedicationResponse,
    DashboardStats,
    PaginatedPatients, PaginatedConsultations, PaginatedPrescriptions, PaginatedMedications
)
from src.services import core

router = APIRouter()


# Patient Routes
@router.get("/patients", response_model=PaginatedPatients)
def list_patients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_patient(store, patient_id)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


@router.get("/patients/{patient_id}/summary", response_model=PatientSummary)
def get_patient_summary(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    summary = core.get_patient_summary(store, patient_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Patient not found")
    return summary


# Consultation Routes
@router.get("/consultations", response_model=PaginatedConsultations)
def list_consultations(
    patient_id: Optional[str] = Query(default=None),
    doctor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    visit_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_consultations(
        store, patient_id=patient_id, doctor_id=doctor_id, status=status, visit_type=visit_type,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/consultations", response_model=ConsultationResponse, status_code=201)
def create_consultation(body: ConsultationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_consultation(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/consultations/{consultation_id}", response_model=ConsultationResponse)
def get_consultation(consultation_id: str, store: dict[str, Any] = Depends(get_store)):
    consultation = core.get_consultation(store, consultation_id)
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return consultation


@router.put("/consultations/{consultation_id}", response_model=ConsultationResponse)
def update_consultation(consultation_id: str, body: ConsultationUpdate, store: dict[str, Any] = Depends(get_store)):
    consultation = core.update_consultation(store, consultation_id, body)
    if not consultation:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return consultation


@router.delete("/consultations/{consultation_id}", status_code=204)
def delete_consultation(consultation_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_consultation(store, consultation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return None


@router.post("/consultations/{consultation_id}/vitals", response_model=VitalsResponse, status_code=201)
def add_vitals(consultation_id: str, body: VitalsCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.add_vitals(store, consultation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Consultation not found")
    return result


# Prescription Routes
@router.get("/prescriptions", response_model=PaginatedPrescriptions)
def list_prescriptions(
    patient_id: Optional[str] = Query(default=None),
    consultation_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_prescriptions(
        store, patient_id=patient_id, consultation_id=consultation_id, status=status,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/prescriptions", response_model=PrescriptionResponse, status_code=201)
def create_prescription(body: PrescriptionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_prescription(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient or medication not found")
    return result


@router.get("/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def get_prescription(prescription_id: str, store: dict[str, Any] = Depends(get_store)):
    prescription = core.get_prescription(store, prescription_id)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return prescription


@router.put("/prescriptions/{prescription_id}", response_model=PrescriptionResponse)
def update_prescription(prescription_id: str, body: PrescriptionUpdate, store: dict[str, Any] = Depends(get_store)):
    prescription = core.update_prescription(store, prescription_id, body)
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return prescription


@router.delete("/prescriptions/{prescription_id}", status_code=204)
def delete_prescription(prescription_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_prescription(store, prescription_id)
    if not success:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return None


# Medication Routes
@router.get("/medications", response_model=PaginatedMedications)
def list_medications(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_medications(store, search=search, category=category, page=page, page_size=page_size)


@router.post("/medications", response_model=MedicationResponse, status_code=201)
def create_medication(body: MedicationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_medication(store, body)


@router.get("/medications/{medication_id}", response_model=MedicationResponse)
def get_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    medication = core.get_medication(store, medication_id)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication


@router.put("/medications/{medication_id}", response_model=MedicationResponse)
def update_medication(medication_id: str, body: MedicationUpdate, store: dict[str, Any] = Depends(get_store)):
    medication = core.update_medication(store, medication_id, body)
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")
    return medication


@router.delete("/medications/{medication_id}", status_code=204)
def delete_medication(medication_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_medication(store, medication_id)
    if not success:
        raise HTTPException(status_code=404, detail="Medication not found")
    return None


# Dashboard Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)