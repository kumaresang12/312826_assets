from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    NotificationCreate, NotificationUpdate, NotificationResponse, NotificationListResponse
)

router = APIRouter()

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store, search=search, status=status, program=program,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(
    id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, student_id=student_id, status=status, category=category,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, body.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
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
    body: TaskUpdate,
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
    if not core.delete_task(store, id):
        raise HTTPException(status_code=404, detail="Task not found")

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="uploaded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store, student_id=student_id, status=status, document_type=document_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, body.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_document(store, body)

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
def update_document(
    id: str,
    body: DocumentUpdate,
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
    if not core.delete_document(store, id):
        raise HTTPException(status_code=404, detail="Document not found")

# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store, student_id=student_id, status=status, channel=channel,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, body.student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_notification(store, body)

@router.put("/notifications/{id}", response_model=NotificationResponse)
def update_notification(
    id: str,
    body: NotificationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    notification = core.update_notification(store, id, body)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification