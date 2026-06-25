from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse,
    FeatureCreate, FeatureUpdate, FeatureResponse, FeatureListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=List[WaveResponse])
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_waves(store, status=status, sort_by=sort_by, order=order)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_wave(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Feature endpoints
@router.get("/features", response_model=FeatureListResponse)
def list_features(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_features(
        store,
        wave_id=wave_id,
        status=status,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/features", response_model=FeatureResponse, status_code=201)
def create_feature(
    body: FeatureCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_feature(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/features/{feature_id}", response_model=FeatureResponse)
def get_feature(
    feature_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_feature(store, feature_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature not found")
    return result


@router.put("/features/{feature_id}", response_model=FeatureResponse)
def update_feature(
    feature_id: str,
    body: FeatureUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_feature(store, feature_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/features/{feature_id}", status_code=204)
def delete_feature(
    feature_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_feature(store, feature_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Defect endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    feature_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_defects(
        store,
        feature_id=feature_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_defect(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)