from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse,
    WaveCreate, WaveUpdate, WaveResponse,
    DefectCreate, DefectUpdate, DefectResponse,
    DashboardStats,
    PaginatedApplicationsResponse, PaginatedWavesResponse, PaginatedDefectsResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave Routes
@router.get("/waves", response_model=PaginatedWavesResponse)
def list_waves(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_waves(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(body: WaveCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(wave_id: str, body: WaveUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Application Routes
@router.get("/applications", response_model=PaginatedApplicationsResponse)
def list_applications(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, search=search, status=status, wave_id=wave_id, priority=priority, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(application_id: str, body: ApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Defect Routes
@router.get("/defects", response_model=PaginatedDefectsResponse)
def list_defects(
    search: Optional[str] = Query(default=None, max_length=100),
    application_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_defects(store, search=search, application_id=application_id, severity=severity, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_defect(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(defect_id: str, body: DefectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)