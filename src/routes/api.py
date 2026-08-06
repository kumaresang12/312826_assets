from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    LeadCreate, LeadUpdate, LeadResponse, LeadListResponse, LeadAssignment,
    QualityScoreBreakdown, AssignmentHistoryResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Lead Endpoints
@router.get("/leads", response_model=LeadListResponse)
def list_leads(
    status: Optional[str] = Query(default=None),
    lead_source: Optional[str] = Query(default=None),
    product_interest: Optional[str] = Query(default=None),
    min_quality_score: Optional[int] = Query(default=None, ge=0, le=100),
    max_quality_score: Optional[int] = Query(default=None, ge=0, le=100),
    assigned_to_id: Optional[str] = Query(default=None),
    submitted_by_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_leads(
        store,
        status=status,
        lead_source=lead_source,
        product_interest=product_interest,
        min_quality_score=min_quality_score,
        max_quality_score=max_quality_score,
        assigned_to_id=assigned_to_id,
        submitted_by_id=submitted_by_id,
        date_from=date_from,
        date_to=date_to,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(body: LeadCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_lead(store, body)


@router.get("/leads/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.put("/leads/{lead_id}", response_model=LeadResponse)
def update_lead(lead_id: str, body: LeadUpdate, store: dict[str, Any] = Depends(get_store)):
    lead = core.update_lead(store, lead_id, body)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.delete("/leads/{lead_id}", status_code=204)
def delete_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_lead(store, lead_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Lead not found")
    return None


@router.post("/leads/{lead_id}/submit", response_model=LeadResponse)
def submit_lead_for_review(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    result = core.submit_lead_for_review(store, lead_id)
    if "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail="Lead not found")
        elif result["error"] == "low_score":
            raise HTTPException(status_code=422, detail=result["message"])
        elif result["error"] == "invalid_status":
            raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.post("/leads/{lead_id}/assign", response_model=LeadResponse)
def assign_lead(lead_id: str, body: LeadAssignment, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    result = core.assign_lead(store, lead_id, body)
    if "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        elif result["error"] == "invalid_assignee":
            raise HTTPException(status_code=422, detail=result["message"])
        elif result["error"] == "invalid_status":
            raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/leads/{lead_id}/quality-score", response_model=QualityScoreBreakdown)
def get_lead_quality_score(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return core.get_quality_score_breakdown(store, lead_id)


@router.get("/leads/{lead_id}/assignment-history", response_model=List[AssignmentHistoryResponse])
def get_lead_assignment_history(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return core.get_assignment_history(store, lead_id)


# Team Member Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store,
        role=role,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team_member(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    member = core.get_team_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(member_id: str, body: TeamMemberUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team_member(store, member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_team_member(store, member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Cannot delete team member with active assigned leads")
    return None


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        is_read=is_read,
        notification_type=notification_type,
        page=page,
        page_size=page_size
    )


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@router.post("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    count = core.mark_all_notifications_read(store)
    return {"marked_count": count}


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)