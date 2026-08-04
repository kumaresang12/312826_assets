from datetime import datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    IncidentRequest, IncidentResponse, PaginatedIncidentResponse,
    PaginatedAnomalyResponse, PaginatedRecommendationResponse,
    PaginatedAgentDecisionResponse, ApprovalRequest, RejectionRequest,
    ExecutiveDashboardResponse, OperationsDashboardResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/incidents", response_model=PaginatedIncidentResponse)
def get_incidents(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    system_id: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        status=status,
        priority=priority,
        category=category,
        system_id=system_id,
        assigned_to=assigned_to,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_incident(store, body)

@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.get_incident(store, id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.put("/incidents/{id}", response_model=IncidentResponse)
def update_incident(
    id: str,
    body: IncidentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    incident = core.update_incident(store, id, body)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident

@router.get("/anomalies", response_model=PaginatedAnomalyResponse)
def get_anomalies(
    system_id: Optional[str] = Query(None),
    metric_name: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_anomalies(
        store,
        system_id=system_id,
        metric_name=metric_name,
        severity=severity,
        status=status,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )

@router.post("/anomalies/{id}/acknowledge", response_model=core.AnomalyResponse)
def acknowledge_anomaly(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    anomaly = core.acknowledge_anomaly(store, id)
    if not anomaly:
        raise HTTPException(status_code=404, detail="Anomaly not found")
    return anomaly

@router.get("/recommendations", response_model=PaginatedRecommendationResponse)
def get_recommendations(
    incident_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recommendations(
        store,
        incident_id=incident_id,
        status=status,
        risk_level=risk_level,
        page=page,
        page_size=page_size
    )

@router.post("/recommendations/{id}/approve", response_model=core.RecommendationResponse)
def approve_recommendation(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    recommendation = core.approve_recommendation(store, id, body.comment)
    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    return recommendation

@router.post("/recommendations/{id}/reject", response_model=core.RecommendationResponse)
def reject_recommendation(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    recommendation = core.reject_recommendation(store, id, body.reason)
    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    return recommendation

@router.get("/agent-decisions", response_model=PaginatedAgentDecisionResponse)
def get_agent_decisions(
    agent_type: Optional[str] = Query(None),
    incident_id: Optional[str] = Query(None),
    from_date: Optional[datetime] = Query(None),
    to_date: Optional[datetime] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agent_decisions(
        store,
        agent_type=agent_type,
        incident_id=incident_id,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )

@router.get("/dashboard/executive", response_model=ExecutiveDashboardResponse)
def get_executive_dashboard(
    time_range: str = Query("30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_executive_dashboard(store, time_range)

@router.get("/dashboard/operations", response_model=OperationsDashboardResponse)
def get_operations_dashboard(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_operations_dashboard(store)