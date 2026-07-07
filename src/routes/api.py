from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    Employee, CreateEmployeeRequest, UpdateEmployeeRequest,
    Document, CreateDocumentRequest, UpdateDocumentRequest,
    Task, CreateTaskRequest, UpdateTaskRequest,
    DashboardStats, Pagination
)
from src.services import core

router = APIRouter()

# Employee endpoints
@router.get("/employees")
def get_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store,
        search=search,
        department=department,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/employees", response_model=Employee, status_code=201)
def create_employee(
    body: CreateEmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=Employee)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=Employee)
def update_employee(
    id: str,
    body: UpdateEmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_employee(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Employee not found")

# Document endpoints
@router.get("/documents")
def get_documents(
    employee_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        employee_id=employee_id,
        document_type=document_type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/documents", response_model=Document, status_code=201)
def create_document(
    body: CreateDocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_document(store, body)

@router.get("/documents/{id}", response_model=Document)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=Document)
def update_document(
    id: str,
    body: UpdateDocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_document(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")

# Task endpoints
@router.get("/tasks")
def get_tasks(
    employee_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        employee_id=employee_id,
        assigned_to=assigned_to,
        status=status,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/tasks", response_model=Task, status_code=201)
def create_task(
    body: CreateTaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=Task)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=Task)
def update_task(
    id: str,
    body: UpdateTaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_task(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found")

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)