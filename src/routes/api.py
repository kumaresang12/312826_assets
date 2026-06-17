"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    OrientationModuleCreate, OrientationModuleUpdate, OrientationModuleResponse, OrientationModuleListResponse,
    StudentProgressCreate, StudentProgressUpdate, StudentProgressResponse, StudentProgressListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all students with filtering and pagination."""
    return core.get_students(
        store,
        search=search,
        status=status,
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
    """Create a new student profile."""
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get student by ID."""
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
    """Update student profile."""
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete student record."""
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all documents with filtering."""
    return core.get_documents(
        store,
        student_id=student_id,
        status=status,
        document_type=document_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Upload a new document."""
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get document by ID."""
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
    """Update document metadata or status."""
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a document."""
    if not core.delete_document(store, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Orientation Module endpoints
@router.get("/orientation-modules", response_model=OrientationModuleListResponse)
def list_orientation_modules(
    is_required: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="sequence_order"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all orientation modules."""
    return core.get_orientation_modules(
        store,
        is_required=is_required,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/orientation-modules", response_model=OrientationModuleResponse, status_code=201)
def create_orientation_module(
    body: OrientationModuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new orientation module."""
    result = core.create_orientation_module(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Sequence order already exists")
    return result


@router.get("/orientation-modules/{module_id}", response_model=OrientationModuleResponse)
def get_orientation_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get orientation module by ID."""
    result = core.get_orientation_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/orientation-modules/{module_id}", response_model=OrientationModuleResponse)
def update_orientation_module(
    module_id: str,
    body: OrientationModuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update orientation module."""
    result = core.update_orientation_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "sequence_exists":
        raise HTTPException(status_code=422, detail="Sequence order already exists")
    return result


@router.delete("/orientation-modules/{module_id}", status_code=204)
def delete_orientation_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete orientation module."""
    if not core.delete_orientation_module(store, module_id):
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Student Progress endpoints
@router.get("/student-progress", response_model=StudentProgressListResponse)
def list_student_progress(
    student_id: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List student orientation progress records."""
    return core.get_student_progress_list(
        store,
        student_id=student_id,
        module_id=module_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/student-progress", response_model=StudentProgressResponse, status_code=201)
def create_student_progress(
    body: StudentProgressCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create student progress record."""
    result = core.create_student_progress(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or module not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Progress record for this student and module already exists")
    return result


@router.get("/student-progress/{progress_id}", response_model=StudentProgressResponse)
def get_student_progress(
    progress_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get progress record by ID."""
    result = core.get_student_progress(store, progress_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Progress not found")
    return result


@router.put("/student-progress/{progress_id}", response_model=StudentProgressResponse)
def update_student_progress(
    progress_id: str,
    body: StudentProgressUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update student progress."""
    result = core.update_student_progress(store, progress_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Progress not found")
    return result


@router.delete("/student-progress/{progress_id}", status_code=204)
def delete_student_progress(
    progress_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete progress record."""
    if not core.delete_student_progress(store, progress_id):
        raise HTTPException(status_code=404, detail="Progress not found")
    return None


# Dashboard Stats endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)