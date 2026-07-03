from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentListResponse, StudentResponse, StudentProgressResponse,
    DocumentCreate, DocumentUpdate, DocumentListResponse, DocumentResponse,
    HousingApplicationCreate, HousingApplicationUpdate, HousingApplicationListResponse, HousingApplicationResponse,
    AppointmentCreate, AppointmentUpdate, AppointmentListResponse, AppointmentResponse,
    AdvisorListResponse, AdvisorResponse,
    PaymentCreate, PaymentListResponse, PaymentResponse,
    DashboardStatsResponse
)

router = APIRouter()

@router.get("/health")
async def get_health():
    return {"status": "healthy"}

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    population: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search=search, status=status, population=population, page=page, page_size=page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.get("/students/{id}/progress", response_model=StudentProgressResponse)
def get_student_progress(id: str, store: dict[str, Any] = Depends(get_store)):
    progress = core.get_student_progress(store, id)
    if not progress:
        raise HTTPException(status_code=404, detail="Student not found")
    return progress

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    student_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, student_id=student_id, document_type=document_type, status=status, page=page, page_size=page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_document(store, body)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

# Housing Application endpoints
@router.get("/housing/applications", response_model=HousingApplicationListResponse)
def get_housing_applications(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_housing_applications(store, student_id=student_id, status=status, page=page, page_size=page_size)

@router.post("/housing/applications", response_model=HousingApplicationResponse, status_code=201)
def create_housing_application(body: HousingApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_housing_application(store, body)

@router.get("/housing/applications/{id}", response_model=HousingApplicationResponse)
def get_housing_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_housing_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Housing application not found")
    return application

@router.put("/housing/applications/{id}", response_model=HousingApplicationResponse)
def update_housing_application(id: str, body: HousingApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    application = core.update_housing_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Housing application not found")
    return application

# Appointment endpoints
@router.get("/appointments", response_model=AppointmentListResponse)
def get_appointments(
    student_id: Optional[str] = Query(default=None),
    advisor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appointments(
        store, student_id=student_id, advisor_id=advisor_id, status=status,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
def create_appointment(body: AppointmentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_appointment(store, body)

@router.get("/appointments/{id}", response_model=AppointmentResponse)
def get_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    appointment = core.get_appointment(store, id)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.put("/appointments/{id}", response_model=AppointmentResponse)
def update_appointment(id: str, body: AppointmentUpdate, store: dict[str, Any] = Depends(get_store)):
    appointment = core.update_appointment(store, id, body)
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appointment

@router.delete("/appointments/{id}", status_code=204)
def delete_appointment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_appointment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Appointment not found")

# Advisor endpoints
@router.get("/advisors", response_model=AdvisorListResponse)
def get_advisors(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    available_only: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_advisors(
        store, search=search, department=department, available_only=available_only,
        page=page, page_size=page_size
    )

@router.get("/advisors/{id}", response_model=AdvisorResponse)
def get_advisor(id: str, store: dict[str, Any] = Depends(get_store)):
    advisor = core.get_advisor(store, id)
    if not advisor:
        raise HTTPException(status_code=404, detail="Advisor not found")
    return advisor

@router.get("/advisors/{id}/advisees", response_model=StudentListResponse)
def get_advisor_advisees(
    id: str,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    advisees = core.get_advisor_advisees(store, id, status=status, page=page, page_size=page_size)
    if advisees is None:
        raise HTTPException(status_code=404, detail="Advisor not found")
    return advisees

# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(store, student_id=student_id, status=status, page=page, page_size=page_size)

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_payment(store, body)

# Dashboard stats endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)