from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    DatasetCreate, DatasetUpdate, DatasetResponse, DatasetListResponse,
    ValidationCreate, ValidationResponse, ValidationListResponse,
    ReconciliationCreate, ReconciliationResponse, ReconciliationListResponse,
    DashboardStatsResponse, HealthResponse, ErrorResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Dataset endpoints
@router.get("/datasets", response_model=DatasetListResponse)
def list_datasets(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    data_source: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_datasets(
        store,
        search=search,
        status=status,
        data_source=data_source,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/datasets", response_model=DatasetResponse, status_code=201)
def create_dataset(
    body: DatasetCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_dataset(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/datasets/{id}", response_model=DatasetResponse)
def get_dataset(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_dataset(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return result


@router.put("/datasets/{id}", response_model=DatasetResponse)
def update_dataset(
    id: str,
    body: DatasetUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_dataset(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/datasets/{id}", status_code=204)
def delete_dataset(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_dataset(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return None


# Validation endpoints
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    dataset_id: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validations(
        store,
        dataset_id=dataset_id,
        validation_type=validation_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_validation(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/validations/{id}", response_model=ValidationResponse)
def get_validation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{id}", status_code=204)
def delete_validation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_validation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Reconciliation endpoints
@router.get("/reconciliations", response_model=ReconciliationListResponse)
def list_reconciliations(
    dataset_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    match_rate_min: Optional[float] = Query(default=None, ge=0, le=100),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reconciliations(
        store,
        dataset_id=dataset_id,
        status=status,
        match_rate_min=match_rate_min,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/reconciliations", response_model=ReconciliationResponse, status_code=201)
def create_reconciliation(
    body: ReconciliationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_reconciliation(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/reconciliations/{id}", response_model=ReconciliationResponse)
def get_reconciliation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_reconciliation(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Reconciliation not found")
    return result


@router.delete("/reconciliations/{id}", status_code=204)
def delete_reconciliation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_reconciliation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Reconciliation not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)