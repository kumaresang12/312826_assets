from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse,
    ParallelRunCreate, ParallelRunUpdate, ParallelRunResponse,
    DefectCreate, DefectUpdate, DefectResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def get_health():
    return {"status": "healthy"}

# Service endpoints
@router.get("/services")
def get_services(
    status: Optional[str] = Query(default=None, regex="^(planning|in_progress|parallel_run|validated|failed)$"),
    team: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_services(store, status=status, team=team, page=page, page_size=page_size)
    return {
        "items": result["services"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_service(store, body)

@router.get("/services/{id}", response_model=ServiceResponse)
def get_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.get_service(store, id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/services/{id}", response_model=ServiceResponse)
def update_service(
    id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.update_service(store, id, body)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.delete("/services/{id}", status_code=204)
def delete_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_service(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Service not found")

# Parallel Run endpoints
@router.get("/parallel-runs")
def get_parallel_runs(
    service_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None, regex="^(scheduled|running|completed|failed)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_parallel_runs(store, service_id=service_id, status=status, page=page, page_size=page_size)
    return {
        "items": result["parallel_runs"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/parallel-runs", response_model=ParallelRunResponse, status_code=201)
def create_parallel_run(
    body: ParallelRunCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_parallel_run(store, body)

@router.get("/parallel-runs/{id}", response_model=ParallelRunResponse)
def get_parallel_run(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    parallel_run = core.get_parallel_run(store, id)
    if not parallel_run:
        raise HTTPException(status_code=404, detail="Parallel run not found")
    return parallel_run

@router.put("/parallel-runs/{id}", response_model=ParallelRunResponse)
def update_parallel_run(
    id: str,
    body: ParallelRunUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    parallel_run = core.update_parallel_run(store, id, body)
    if not parallel_run:
        raise HTTPException(status_code=404, detail="Parallel run not found")
    return parallel_run

# Defect endpoints
@router.get("/defects")
def get_defects(
    service_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None, regex="^(P0|P1|P2|P3)$"),
    status: Optional[str] = Query(default=None, regex="^(open|in_progress|resolved|closed)$"),
    assigned_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_defects(store, service_id=service_id, priority=priority, status=status, 
                             assigned_to=assigned_to, page=page, page_size=page_size)
    return {
        "items": result["defects"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_defect(store, body)

@router.get("/defects/{id}", response_model=DefectResponse)
def get_defect(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    defect = core.get_defect(store, id)
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    return defect

@router.put("/defects/{id}", response_model=DefectResponse)
def update_defect(
    id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    defect = core.update_defect(store, id, body)
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    return defect