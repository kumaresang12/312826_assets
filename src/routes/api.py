from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    AuditLogResponse, PaginatedAuditLogResponse,
    IncidentRequest, IncidentResponse, PaginatedIncidentResponse,
    ComplianceCheckRequest, ComplianceCheckResponse, PaginatedComplianceCheckResponse,
    DashboardMetricsResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Audit Logs
@router.get("/audit-logs", response_model=PaginatedAuditLogResponse)
def get_audit_logs(
    user_id: Optional[str] = None,
    action_type: Optional[str] = None,
    resource_type: Optional[str] = None,
    compliance_framework: Optional[str] = None,
    severity: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        user_id=user_id,
        action_type=action_type,
        resource_type=resource_type,
        compliance_framework=compliance_framework,
        severity=severity,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )

@router.get("/audit-logs/{id}", response_model=AuditLogResponse)
def get_audit_log(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    audit_log = core.get_audit_log(store, id)
    if not audit_log:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return audit_log

# Incidents
@router.get("/incidents", response_model=PaginatedIncidentResponse)
def get_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    incident_type: Optional[str] = None,
    assigned_to: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        status=status,
        severity=severity,
        incident_type=incident_type,
        assigned_to=assigned_to,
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

# Compliance Checks
@router.get("/compliance-checks", response_model=PaginatedComplianceCheckResponse)
def get_compliance_checks(
    framework: Optional[str] = None,
    status: Optional[str] = None,
    control_category: Optional[str] = None,
    last_run_after: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_compliance_checks(
        store,
        framework=framework,
        status=status,
        control_category=control_category,
        last_run_after=last_run_after,
        page=page,
        page_size=page_size
    )

@router.post("/compliance-checks", response_model=ComplianceCheckResponse, status_code=201)
def create_compliance_check(
    body: ComplianceCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_compliance_check(store, body)

@router.get("/compliance-checks/{id}", response_model=ComplianceCheckResponse)
def get_compliance_check(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    check = core.get_compliance_check(store, id)
    if not check:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return check

@router.put("/compliance-checks/{id}", response_model=ComplianceCheckResponse)
def update_compliance_check(
    id: str,
    body: ComplianceCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    check = core.update_compliance_check(store, id, body)
    if not check:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return check

@router.post("/compliance-checks/{id}/run", response_model=ComplianceCheckResponse)
def run_compliance_check(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    check = core.run_compliance_check(store, id)
    if not check:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return check

# Dashboard
@router.get("/dashboard/metrics", response_model=DashboardMetricsResponse)
def get_dashboard_metrics(
    timeframe: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, timeframe)