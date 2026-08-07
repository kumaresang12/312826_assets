from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CandidateCreate,
    CandidateUpdate,
    CandidateResponse,
    CandidateListResponse,
    EmailTemplateCreate,
    EmailTemplateUpdate,
    EmailTemplateResponse,
    EmailTemplateListResponse,
    RejectionEmailCreate,
    RejectionEmailUpdate,
    RejectionEmailResponse,
    RejectionEmailListResponse,
    ApprovalRequest,
    RejectRequest,
    AuditLogResponse,
    AuditLogListResponse,
    DashboardStats,
    RecentActivityResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Candidate Endpoints
@router.get("/candidates", response_model=CandidateListResponse)
def list_candidates(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    candidate_type: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_candidates(
        store,
        search=search,
        status=status,
        candidate_type=candidate_type,
        region=region,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/candidates", response_model=CandidateResponse, status_code=201)
def create_candidate(
    body: CandidateCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_candidate(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/candidates/{id}", response_model=CandidateResponse)
def get_candidate(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_candidate(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return result


@router.put("/candidates/{id}", response_model=CandidateResponse)
def update_candidate(
    id: str,
    body: CandidateUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_candidate(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Candidate not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/candidates/{id}", status_code=204)
def delete_candidate(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_candidate(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return None


# Email Template Endpoints
@router.get("/email-templates", response_model=EmailTemplateListResponse)
def list_email_templates(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    stage: Optional[str] = Query(default=None),
    audience_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_email_templates(
        store,
        search=search,
        tier=tier,
        stage=stage,
        audience_type=audience_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/email-templates", response_model=EmailTemplateResponse, status_code=201)
def create_email_template(
    body: EmailTemplateCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_email_template(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/email-templates/{id}", response_model=EmailTemplateResponse)
def get_email_template(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_email_template(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Email template not found")
    return result


@router.put("/email-templates/{id}", response_model=EmailTemplateResponse)
def update_email_template(
    id: str,
    body: EmailTemplateUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_email_template(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Email template not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/email-templates/{id}", status_code=204)
def delete_email_template(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_email_template(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Email template not found")
    return None


# Rejection Email Endpoints
@router.get("/rejection-emails", response_model=RejectionEmailListResponse)
def list_rejection_emails(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    exception_type: Optional[str] = Query(default=None),
    trigger_point: Optional[str] = Query(default=None),
    sla_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_rejection_emails(
        store,
        search=search,
        status=status,
        exception_type=exception_type,
        trigger_point=trigger_point,
        sla_status=sla_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/rejection-emails", response_model=RejectionEmailResponse, status_code=201)
def create_rejection_email(
    body: RejectionEmailCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_rejection_email(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/rejection-emails/{id}", response_model=RejectionEmailResponse)
def get_rejection_email(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_rejection_email(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    return result


@router.put("/rejection-emails/{id}", response_model=RejectionEmailResponse)
def update_rejection_email(
    id: str,
    body: RejectionEmailUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_rejection_email(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/rejection-emails/{id}", status_code=204)
def delete_rejection_email(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_rejection_email(store, id)
    if result is False:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/rejection-emails/{id}/approve", response_model=RejectionEmailResponse)
def approve_rejection_email(
    id: str,
    body: Optional[ApprovalRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    approval_notes = body.approval_notes if body else None
    result = core.approve_rejection_email(store, id, approval_notes)
    if not result:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/rejection-emails/{id}/reject", response_model=RejectionEmailResponse)
def reject_rejection_email(
    id: str,
    body: RejectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_rejection_email(store, id, body.rejection_reason)
    if not result:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/rejection-emails/{id}/send", response_model=RejectionEmailResponse)
def send_rejection_email(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_rejection_email(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Rejection email not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    search: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        search=search,
        event_type=event_type,
        entity_type=entity_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/audit-logs/{id}", response_model=AuditLogResponse)
def get_audit_log(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_audit_log(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit)