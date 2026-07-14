from fastapi import APIRouter, Depends, HTTPException, Query, Form, File, UploadFile
from typing import Any, List, Optional
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    CreateStudentRequest, UpdateStudentRequest, Student,
    CreateHoldRequest, Hold, UpdateHoldStatusRequest,
    CreatePaymentRequest, Payment,
    Document, UpdateDocumentStatusRequest,
    AuditLog, AdvancePhaseRequest,
    StudentListResponse, HoldListResponse, PaymentListResponse,
    DocumentListResponse, AuditLogListResponse
)
from src.services import core

router = APIRouter()

# Students
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(None),
    phase: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_students(store, search=search, phase=phase, status=status, page=page, page_size=page_size)
    return StudentListResponse(
        items=result["students"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/students", response_model=Student, status_code=201)
def create_student(body: CreateStudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{student_id}", response_model=Student)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    return student

@router.put("/students/{student_id}", response_model=Student)
def update_student(student_id: str, body: UpdateStudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    return student

@router.patch("/students/{student_id}/phase", response_model=Student)
def advance_student_phase(student_id: str, body: AdvancePhaseRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.advance_student_phase(store, student_id, body.target_phase, body.notes)
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    return student

# Holds
@router.get("/holds", response_model=HoldListResponse)
def get_holds(
    student_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_holds(store, student_id=student_id, hold_type=type, status=status, page=page, page_size=page_size)
    return HoldListResponse(
        items=result["holds"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/holds", response_model=Hold, status_code=201)
def create_hold(body: CreateHoldRequest, store: dict[str, Any] = Depends(get_store)):
    # Verify student exists
    if not core.get_student(store, body.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_hold(store, body)

@router.get("/holds/{hold_id}", response_model=Hold)
def get_hold(hold_id: str, store: dict[str, Any] = Depends(get_store)):
    hold = core.get_hold(store, hold_id)
    if not hold:
        raise HTTPException(status_code=404, detail="Not found")
    return hold

@router.patch("/holds/{hold_id}", response_model=Hold)
def update_hold_status(hold_id: str, body: UpdateHoldStatusRequest, store: dict[str, Any] = Depends(get_store)):
    hold = core.update_hold_status(store, hold_id, body.status, body.resolution_notes)
    if not hold:
        raise HTTPException(status_code=404, detail="Not found")
    return hold

# Payments
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    payment_type: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_payments(store, student_id=student_id, status=status, payment_type=payment_type, page=page, page_size=page_size)
    return PaymentListResponse(
        items=result["payments"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/payments", response_model=Payment, status_code=201)
def create_payment(body: CreatePaymentRequest, store: dict[str, Any] = Depends(get_store)):
    # Verify student exists
    if not core.get_student(store, body.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_payment(store, body)

@router.get("/payments/{payment_id}", response_model=Payment)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Not found")
    return payment

# Documents
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    student_id: Optional[str] = Query(None),
    document_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_documents(store, student_id=student_id, document_type=document_type, status=status, page=page, page_size=page_size)
    return DocumentListResponse(
        items=result["documents"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/documents", response_model=Document, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    student_id: str = Form(...),
    document_type: str = Form(...),
    description: Optional[str] = Form(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.upload_document(store, file, student_id, document_type, description)

@router.get("/documents/{document_id}", response_model=Document)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Not found")
    return document

@router.patch("/documents/{document_id}", response_model=Document)
def update_document_status(document_id: str, body: UpdateDocumentStatusRequest, store: dict[str, Any] = Depends(get_store)):
    document = core.update_document_status(store, document_id, body.status, body.verification_notes)
    if not document:
        raise HTTPException(status_code=404, detail="Not found")
    return document

# Audit Logs
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    student_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_audit_logs(store, student_id=student_id, action=action, entity_type=entity_type, 
                                 start_date=start_date, end_date=end_date, page=page, page_size=page_size)
    return AuditLogListResponse(
        items=result["audit_logs"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )