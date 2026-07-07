from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, Response
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
import io

from src.database import get_store
from src.schemas import (
    EmployeeRequest, EmployeeResponse, EmployeeListResponse,
    DocumentRequest, DocumentResponse, DocumentListResponse, DocumentStatusUpdate,
    TaskRequest, TaskResponse, TaskListResponse,
    TrainingModuleRequest, TrainingModuleResponse, TrainingModuleListResponse,
    TrainingAssignmentRequest, TrainingAssignmentResponse, TrainingAssignmentListResponse,
    TrainingProgressUpdate
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def get_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store, search=search, department=department, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    employee_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store, employee_id=employee_id, document_type=document_type, 
        status=status, page=page, page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    employee_id: str = Form(...),
    document_type: str = Form(...),
    name: str = Form(...),
    description: Optional[str] = Form(default=None),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_document(
        store, employee_id=employee_id, document_type=document_type,
        name=name, description=description, file=file
    )

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document_status(
    id: str,
    body: DocumentStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document_status(store, id, body.status, body.review_notes)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.get("/documents/{id}/download")
def download_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    file_data, filename, content_type = core.download_document(store, id)
    if not file_data:
        raise HTTPException(status_code=404, detail="Document not found")
    
    return StreamingResponse(
        io.BytesIO(file_data),
        media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    employee_id: Optional[str] = Query(default=None),
    assignee_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    overdue_only: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store, employee_id=employee_id, assignee_type=assignee_type,
        status=status, priority=priority, overdue_only=overdue_only,
        page=page, page_size=page_size
    )

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# Training Module endpoints
@router.get("/training-modules", response_model=TrainingModuleListResponse)
def get_training_modules(
    module_type: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_modules(
        store, module_type=module_type, department=department,
        page=page, page_size=page_size
    )

@router.post("/training-modules", response_model=TrainingModuleResponse, status_code=201)
def create_training_module(
    body: TrainingModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_training_module(store, body)

@router.get("/training-modules/{id}", response_model=TrainingModuleResponse)
def get_training_module(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.get_training_module(store, id)
    if not module:
        raise HTTPException(status_code=404, detail="Training module not found")
    return module

@router.put("/training-modules/{id}", response_model=TrainingModuleResponse)
def update_training_module(
    id: str,
    body: TrainingModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.update_training_module(store, id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Training module not found")
    return module

# Training Assignment endpoints
@router.get("/training-assignments", response_model=TrainingAssignmentListResponse)
def get_training_assignments(
    employee_id: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_assignments(
        store, employee_id=employee_id, module_id=module_id,
        status=status, page=page, page_size=page_size
    )

@router.post("/training-assignments", response_model=TrainingAssignmentResponse, status_code=201)
def create_training_assignment(
    body: TrainingAssignmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_training_assignment(store, body)

@router.put("/training-assignments/{id}/progress", response_model=TrainingAssignmentResponse)
def update_training_progress(
    id: str,
    body: TrainingProgressUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    assignment = core.update_training_progress(store, id, body.progress_percentage, body.status)
    if not assignment:
        raise HTTPException(status_code=404, detail="Training assignment not found")
    return assignment