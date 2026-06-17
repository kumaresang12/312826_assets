from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    DocumentCreate, DocumentUpdate, DocumentReview, DocumentResponse, DocumentListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    NotificationCreate, NotificationUpdate, NotificationResponse, NotificationListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student Routes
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
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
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


# Document Routes
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    student_id: Optional[str] = Query(default=None),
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
        student_id=student_id,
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


@router.post("/documents/{document_id}/review", response_model=DocumentResponse)
def review_document(
    document_id: str,
    body: DocumentReview,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.review_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        student_id=student_id,
        status=status,
        category=category,
        is_overdue=is_overdue,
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
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if result == "dependency_not_found":
        raise HTTPException(status_code=422, detail="Dependency task not found or belongs to different student")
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
    if result == "dependency_not_found":
        raise HTTPException(status_code=422, detail="Dependency task not found or belongs to different student")
    if result == "dependency_not_completed":
        raise HTTPException(status_code=422, detail="Cannot progress task while dependency is not completed")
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


# Notification Routes
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    student_id: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        student_id=student_id,
        is_read=is_read,
        notification_type=notification_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_notification(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/{notification_id}", response_model=NotificationResponse)
def update_notification(
    notification_id: str,
    body: NotificationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_notification(store, notification_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.delete("/notifications/{notification_id}", status_code=204)
def delete_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_notification(store, notification_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)