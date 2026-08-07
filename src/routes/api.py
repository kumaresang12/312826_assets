from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DecisionCreate,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    TaskCreate, TaskUpdate, TaskCompletion, TaskResponse, TaskListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    applicant_name: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    min_loan_amount: Optional[float] = Query(default=None),
    max_loan_amount: Optional[float] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store,
        status=status,
        applicant_name=applicant_name,
        assigned_to=assigned_to,
        min_loan_amount=min_loan_amount,
        max_loan_amount=max_loan_amount,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_application(store, body)


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_application(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/applications/{id}/decision", response_model=ApplicationResponse)
def record_decision(
    id: str,
    body: DecisionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.record_decision(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    application_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        application_id=application_id,
        document_type=document_type,
        validation_status=validation_status,
        page=page,
        page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_document(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_document(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(
    id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_document(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.post("/documents/{id}/validate", response_model=DocumentResponse)
def validate_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.validate_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    application_id: Optional[str] = Query(default=None),
    assigned_role: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        application_id=application_id,
        assigned_role=assigned_role,
        assigned_to=assigned_to,
        status=status,
        task_type=task_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{id}/complete", response_model=TaskResponse)
def complete_task(
    id: str,
    body: TaskCompletion,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.complete_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)