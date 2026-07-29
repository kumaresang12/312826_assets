from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    IncidentRequest, IncidentResponse, IncidentListResponse,
    SystemRequest, SystemResponse, SystemListResponse,
    RemediationRequest, RemediationResponse,
    ExecutiveDashboard, OperationsDashboard, SystemMetrics
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Incident endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def get_incidents(
    status: Optional[List[str]] = Query(default=None),
    severity: Optional[List[str]] = Query(default=None),
    system: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incidents(
        store,
        status=status,
        severity=severity,
        system=system,
        search=search,
        page=page,
        page_size=page_size
    )
    return IncidentListResponse(**result)

@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.create_incident(store, body)
    if not incident:
        raise HTTPException(status_code=404, detail="System not found")
    return IncidentResponse(**incident)

@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.get_incident(store, id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentResponse(**incident)

@router.put("/incidents/{id}", response_model=IncidentResponse)
def update_incident(
    id: str,
    body: IncidentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.update_incident(store, id, body)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentResponse(**incident)

@router.delete("/incidents/{id}", status_code=204)
def delete_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_incident(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")

@router.post("/incidents/{id}/remediation", response_model=RemediationResponse, status_code=201)
def execute_remediation(
    id: str,
    body: RemediationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    remediation = core.execute_remediation(store, id, body)
    if not remediation:
        raise HTTPException(status_code=404, detail="Incident not found")
    return RemediationResponse(**remediation)

# Dashboard endpoints
@router.get("/dashboards/executive", response_model=ExecutiveDashboard)
def get_executive_dashboard(
    store: dict[str, Any] = Depends(get_store)
):
    dashboard = core.get_executive_dashboard(store)
    return ExecutiveDashboard(**dashboard)

@router.get("/dashboards/operations", response_model=OperationsDashboard)
def get_operations_dashboard(
    time_range: str = Query(default="6h", regex="^(1h|6h|24h|7d)$"),
    store: dict[str, Any] = Depends(get_store)
):
    dashboard = core.get_operations_dashboard(store, time_range)
    return OperationsDashboard(**dashboard)

# System endpoints
@router.get("/systems", response_model=SystemListResponse)
def get_systems(
    environment: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_systems(store, environment=environment, status=status, search=search)
    return SystemListResponse(**result)

@router.post("/systems", response_model=SystemResponse, status_code=201)
def create_system(
    body: SystemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    system = core.create_system(store, body)
    return SystemResponse(**system)

@router.get("/systems/{id}", response_model=SystemResponse)
def get_system(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    system = core.get_system(store, id)
    if not system:
        raise HTTPException(status_code=404, detail="System not found")
    return SystemResponse(**system)

@router.put("/systems/{id}", response_model=SystemResponse)
def update_system(
    id: str,
    body: SystemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    system = core.update_system(store, id, body)
    if not system:
        raise HTTPException(status_code=404, detail="System not found")
    return SystemResponse(**system)

@router.delete("/systems/{id}", status_code=204)
def delete_system(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_system(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="System not found")

@router.get("/systems/{id}/metrics", response_model=SystemMetrics)
def get_system_metrics(
    id: str,
    time_range: str = Query(default="1h", regex="^(1h|6h|24h)$"),
    store: dict[str, Any] = Depends(get_store)
):
    metrics = core.get_system_metrics(store, id, time_range)
    if not metrics:
        raise HTTPException(status_code=404, detail="System not found")
    return SystemMetrics(**metrics)