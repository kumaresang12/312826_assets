from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    Dashboard, DashboardCreate, DashboardUpdate, DashboardListResponse,
    Incident, IncidentCreate, IncidentUpdate, IncidentListResponse,
    Agent, AgentCreate, AgentUpdate, AgentListResponse
)
from src.services import core

router = APIRouter()

# Dashboard routes
@router.get("/dashboards", response_model=DashboardListResponse)
def get_dashboards(
    type: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_dashboards(store, type=type, region=region, page=page, page_size=page_size)
    return DashboardListResponse(**result)

@router.post("/dashboards", response_model=Dashboard, status_code=201)
def create_dashboard(
    body: DashboardCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_dashboard(store, body)

@router.get("/dashboards/{id}", response_model=Dashboard)
def get_dashboard(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    dashboard = core.get_dashboard(store, id)
    if not dashboard:
        raise HTTPException(status_code=404, detail="Dashboard not found")
    return dashboard

@router.put("/dashboards/{id}", response_model=Dashboard)
def update_dashboard(
    id: str,
    body: DashboardUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    dashboard = core.update_dashboard(store, id, body)
    if not dashboard:
        raise HTTPException(status_code=404, detail="Dashboard not found")
    return dashboard

@router.delete("/dashboards/{id}", status_code=204)
def delete_dashboard(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_dashboard(store, id):
        raise HTTPException(status_code=404, detail="Dashboard not found")
    return

# Incident routes
@router.get("/incidents", response_model=IncidentListResponse)
def get_incidents(
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    system: Optional[str] = Query(default=None),
    assignee: Optional[str] = Query(default=None),
    created_after: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incidents(
        store, severity=severity, status=status, system=system,
        assignee=assignee, created_after=created_after,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return IncidentListResponse(**result)

@router.post("/incidents", response_model=Incident, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_incident(store, body)

@router.get("/incidents/{id}", response_model=Incident)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.get_incident(store, id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.put("/incidents/{id}", response_model=Incident)
def update_incident(
    id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.update_incident(store, id, body)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.delete("/incidents/{id}", status_code=204)
def delete_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_incident(store, id):
        raise HTTPException(status_code=404, detail="Incident not found")
    return

# Agent routes
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_agents(store, type=type, status=status, region=region, page=page, page_size=page_size)
    return AgentListResponse(**result)

@router.post("/agents", response_model=Agent, status_code=201)
def create_agent(
    body: AgentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_agent(store, body)

@router.get("/agents/{id}", response_model=Agent)
def get_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.get_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.put("/agents/{id}", response_model=Agent)
def update_agent(
    id: str,
    body: AgentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.update_agent(store, id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.delete("/agents/{id}", status_code=204)
def delete_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_agent(store, id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return

@router.post("/agents/{id}/start", response_model=Agent)
def start_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.start_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.post("/agents/{id}/stop", response_model=Agent)
def stop_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.stop_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent