from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    WorkerCreate, WorkerUpdate, WorkerResponse, WorkerListResponse, WorkerProgress,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    EquipmentRequestCreate, EquipmentRequestUpdate, EquipmentRequestResponse, EquipmentRequestListResponse,
    OrientationTaskCreate, OrientationTaskUpdate, OrientationTaskResponse, OrientationTaskListResponse,
    DashboardStats, AlertListResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Worker endpoints
@router.get("/workers", response_model=WorkerListResponse)
def list_workers(
    search: Optional[str] = Query(default=None),
    worker_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    manager_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workers(
        store,
        search=search,
        worker_type=worker_type,
        status=status,
        manager_id=manager_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/workers", response_model=WorkerResponse, status_code=201)
def create_worker(body: WorkerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_worker(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/workers/{worker_id}", response_model=WorkerResponse)
def get_worker(worker_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_worker(store, worker_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


@router.put("/workers/{worker_id}", response_model=WorkerResponse)
def update_worker(worker_id: str, body: WorkerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_worker(store, worker_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


@router.delete("/workers/{worker_id}", status_code=204)
def delete_worker(worker_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_worker(store, worker_id)
    if not result:
        raise HTTPException(status_code=404, detail="Worker not found")
    return None


@router.get("/workers/{worker_id}/progress", response_model=WorkerProgress)
def get_worker_progress(worker_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_worker_progress(store, worker_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    worker_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    expiring_within_days: Optional[int] = Query(default=None, ge=1),
    overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        worker_id=worker_id,
        status=status,
        expiring_within_days=expiring_within_days,
        overdue=overdue,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(document_id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Equipment Request endpoints
@router.get("/equipment-requests", response_model=EquipmentRequestListResponse)
def list_equipment_requests(
    worker_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_equipment_requests(
        store,
        worker_id=worker_id,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/equipment-requests", response_model=EquipmentRequestResponse, status_code=201)
def create_equipment_request(body: EquipmentRequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_equipment_request(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


@router.get("/equipment-requests/{request_id}", response_model=EquipmentRequestResponse)
def get_equipment_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_equipment_request(store, request_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Equipment request not found")
    return result


@router.put("/equipment-requests/{request_id}", response_model=EquipmentRequestResponse)
def update_equipment_request(request_id: str, body: EquipmentRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_equipment_request(store, request_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Equipment request not found")
    return result


@router.delete("/equipment-requests/{request_id}", status_code=204)
def delete_equipment_request(request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_equipment_request(store, request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Equipment request not found")
    return None


# Orientation Task endpoints
@router.get("/orientation-tasks", response_model=OrientationTaskListResponse)
def list_orientation_tasks(
    worker_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    scheduled_from: Optional[str] = Query(default=None),
    scheduled_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_orientation_tasks(
        store,
        worker_id=worker_id,
        status=status,
        scheduled_from=scheduled_from,
        scheduled_to=scheduled_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/orientation-tasks", response_model=OrientationTaskResponse, status_code=201)
def create_orientation_task(body: OrientationTaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_orientation_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Worker not found")
    return result


@router.get("/orientation-tasks/{task_id}", response_model=OrientationTaskResponse)
def get_orientation_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_orientation_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Orientation task not found")
    return result


@router.put("/orientation-tasks/{task_id}", response_model=OrientationTaskResponse)
def update_orientation_task(task_id: str, body: OrientationTaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_orientation_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Orientation task not found")
    return result


@router.delete("/orientation-tasks/{task_id}", status_code=204)
def delete_orientation_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_orientation_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Orientation task not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/alerts", response_model=AlertListResponse)
def get_dashboard_alerts(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_alerts(store, page=page, page_size=page_size)