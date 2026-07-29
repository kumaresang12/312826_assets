from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    IncidentCreate, IncidentUpdate, IncidentResponse,
    SapSystemCreate, SapSystemUpdate, SapSystemResponse,
    RemediationExecute, RemediationActionUpdate, RemediationActionResponse,
    DashboardMetricsResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Incident endpoints
@router.get("/incidents")
def get_incidents(
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    sap_domain: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store, status=status, severity=severity, sap_domain=sap_domain,
        assigned_to=assigned_to, page=page, page_size=page_size,
        sort_by=sort_by, order=order
    )

@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(body: IncidentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_incident(store, body)

@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(id: str, store: dict[str, Any] = Depends(get_store)):
    incident = core.get_incident(store, id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.put("/incidents/{id}", response_model=IncidentResponse)
def update_incident(id: str, body: IncidentUpdate, store: dict[str, Any] = Depends(get_store)):
    incident = core.update_incident(store, id, body)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

# Incident remediation endpoint
@router.post("/incidents/{id}/remediation-actions", response_model=RemediationActionResponse, status_code=201)
def execute_remediation(id: str, body: RemediationExecute, store: dict[str, Any] = Depends(get_store)):
    if not core.get_incident(store, id):
        raise HTTPException(status_code=404, detail="Incident not found")
    return core.execute_remediation(store, id, body)

# SAP System endpoints
@router.get("/sap-systems")
def get_sap_systems(
    system_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sap_systems(
        store, system_type=system_type, status=status,
        page=page, page_size=page_size
    )

@router.post("/sap-systems", response_model=SapSystemResponse, status_code=201)
def create_sap_system(body: SapSystemCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_sap_system(store, body)

@router.get("/sap-systems/{id}", response_model=SapSystemResponse)
def get_sap_system(id: str, store: dict[str, Any] = Depends(get_store)):
    system = core.get_sap_system(store, id)
    if not system:
        raise HTTPException(status_code=404, detail="SAP system not found")
    return system

@router.put("/sap-systems/{id}", response_model=SapSystemResponse)
def update_sap_system(id: str, body: SapSystemUpdate, store: dict[str, Any] = Depends(get_store)):
    system = core.update_sap_system(store, id, body)
    if not system:
        raise HTTPException(status_code=404, detail="SAP system not found")
    return system

@router.delete("/sap-systems/{id}", status_code=204)
def delete_sap_system(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_sap_system(store, id):
        raise HTTPException(status_code=404, detail="SAP system not found")

# Remediation Action endpoints
@router.get("/remediation-actions")
def get_remediation_actions(
    incident_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    action_type: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_remediation_actions(
        store, incident_id=incident_id, status=status,
        action_type=action_type, page=page, page_size=page_size
    )

@router.get("/remediation-actions/{id}", response_model=RemediationActionResponse)
def get_remediation_action(id: str, store: dict[str, Any] = Depends(get_store)):
    action = core.get_remediation_action(store, id)
    if not action:
        raise HTTPException(status_code=404, detail="Remediation action not found")
    return action

@router.put("/remediation-actions/{id}", response_model=RemediationActionResponse)
def update_remediation_action(id: str, body: RemediationActionUpdate, store: dict[str, Any] = Depends(get_store)):
    action = core.update_remediation_action(store, id, body)
    if not action:
        raise HTTPException(status_code=404, detail="Remediation action not found")
    return action

# Dashboard metrics endpoint
@router.get("/dashboard/metrics", response_model=DashboardMetricsResponse)
def get_dashboard_metrics(
    time_range: str = Query(default="1h"),
    sap_domain: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, time_range=time_range, sap_domain=sap_domain)