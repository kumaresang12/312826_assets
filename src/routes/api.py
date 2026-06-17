from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    GuardianCreate, GuardianUpdate, GuardianResponse, GuardianListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemResponse, ChecklistItemListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    grade_level: Optional[int] = Query(default=None, ge=9, le=12),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        status=status,
        grade_level=grade_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    if result == "documents_not_verified":
        raise HTTPException(status_code=400, detail="Cannot complete onboarding: not all documents are verified")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Guardian Endpoints
@router.get("/guardians", response_model=GuardianListResponse)
def list_guardians(
    search: Optional[str] = Query(default=None, max_length=100),
    student_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_guardians(
        store,
        search=search,
        student_id=student_id,
        page=page,
        page_size=page_size,
    )


@router.post("/guardians", response_model=GuardianResponse, status_code=201)
def create_guardian(
    body: GuardianCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_guardian(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/guardians/{guardian_id}", response_model=GuardianResponse)
def get_guardian(
    guardian_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_guardian(store, guardian_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return result


@router.put("/guardians/{guardian_id}", response_model=GuardianResponse)
def update_guardian(
    guardian_id: str,
    body: GuardianUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_guardian(store, guardian_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return result


@router.delete("/guardians/{guardian_id}", status_code=204)
def delete_guardian(
    guardian_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_guardian(store, guardian_id)
    if not success:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return None


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    student_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        student_id=student_id,
        document_type=document_type,
        verification_status=verification_status,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# ChecklistItem Endpoints
@router.get("/checklist-items", response_model=ChecklistItemListResponse)
def list_checklist_items(
    student_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_checklist_items(
        store,
        student_id=student_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/checklist-items", response_model=ChecklistItemResponse, status_code=201)
def create_checklist_item(
    body: ChecklistItemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_checklist_item(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/checklist-items/{checklist_item_id}", response_model=ChecklistItemResponse)
def get_checklist_item(
    checklist_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_checklist_item(store, checklist_item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return result


@router.put("/checklist-items/{checklist_item_id}", response_model=ChecklistItemResponse)
def update_checklist_item(
    checklist_item_id: str,
    body: ChecklistItemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_checklist_item(store, checklist_item_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return result


@router.delete("/checklist-items/{checklist_item_id}", status_code=204)
def delete_checklist_item(
    checklist_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_checklist_item(store, checklist_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)