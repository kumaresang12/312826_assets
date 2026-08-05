from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse, TaskCompleteRequest,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse, DocumentVerifyRequest,
    GateApproveRequest, DashboardStats, AtRiskEmployeeListResponse, HealthResponse
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy"}


# Employee Endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_employees(
        store,
        search=search,
        status=status,
        department=department,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_employee(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
    return result


@router.get("/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_employee(store, employee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: str,
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_employee(store, employee_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
    return result


@router.delete("/employees/{employee_id}", status_code=204)
def delete_employee(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_employee(store, employee_id)
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")
    return None


@router.post("/employees/{employee_id}/gates/{gate_number}/approve", response_model=EmployeeResponse)
def approve_gate(
    employee_id: str,
    gate_number: int,
    body: GateApproveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_gate(store, employee_id, gate_number, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
    return result


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        employee_id=employee_id,
        status=status,
        category=category,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_task(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 404), detail=result.get("message"))
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: str,
    body: Optional[TaskCompleteRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    completion_notes = body.completion_notes if body else None
    result = core.complete_task(store, task_id, completion_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    employee_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        employee_id=employee_id,
        document_type=document_type,
        status=status,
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
    result = core.create_document(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 404), detail=result.get("message"))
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
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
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


@router.post("/documents/{document_id}/verify", response_model=DocumentResponse)
def verify_document(
    document_id: str,
    body: DocumentVerifyRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.verify_document(store, document_id, body.action, body.rejection_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result.get("status_code", 422), detail=result.get("message"))
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/at-risk", response_model=AtRiskEmployeeListResponse)
def get_at_risk_employees(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_at_risk_employees(store, page=page, page_size=page_size)