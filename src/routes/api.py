from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    LeadCreate, LeadUpdate, LeadResponse, LeadListResponse,
    CampaignCreate, CampaignUpdate, CampaignResponse, CampaignListResponse,
    EnrollmentRequest, EnrollmentResponse,
    EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateResponse, EmailTemplateListResponse,
    DashboardStats, SegmentDistribution
)
from src.services import core

router = APIRouter()


# Lead Routes
@router.get("/leads", response_model=LeadListResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    segment: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=100),
    max_score: Optional[int] = Query(default=None, ge=0, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_leads(
        store,
        search=search,
        segment=segment,
        source=source,
        status=status,
        min_score=min_score,
        max_score=max_score,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(
    body: LeadCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_lead(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Lead with this email already exists")
    return result


@router.get("/leads/{lead_id}", response_model=LeadResponse)
def get_lead(
    lead_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.put("/leads/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: str,
    body: LeadUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    lead = core.update_lead(store, lead_id, body)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.delete("/leads/{lead_id}", status_code=204)
def delete_lead(
    lead_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_lead(store, lead_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Lead not found")
    return None


@router.post("/leads/{lead_id}/recalculate-score", response_model=LeadResponse)
def recalculate_lead_score(
    lead_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    lead = core.recalculate_lead_score(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


# Campaign Routes
@router.get("/campaigns", response_model=CampaignListResponse)
def list_campaigns(
    search: Optional[str] = Query(default=None),
    track: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_campaigns(
        store,
        search=search,
        track=track,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/campaigns", response_model=CampaignResponse, status_code=201)
def create_campaign(
    body: CampaignCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_campaign(store, body)


@router.get("/campaigns/{campaign_id}", response_model=CampaignResponse)
def get_campaign(
    campaign_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    campaign = core.get_campaign(store, campaign_id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@router.put("/campaigns/{campaign_id}", response_model=CampaignResponse)
def update_campaign(
    campaign_id: str,
    body: CampaignUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_campaign(store, campaign_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/campaigns/{campaign_id}", status_code=204)
def delete_campaign(
    campaign_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_campaign(store, campaign_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return None


@router.post("/campaigns/{campaign_id}/enroll", response_model=EnrollmentResponse, status_code=201)
def enroll_lead_in_campaign(
    campaign_id: str,
    body: EnrollmentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.enroll_lead_in_campaign(store, campaign_id, body.lead_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Campaign or Lead not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Email Template Routes
@router.get("/email-templates", response_model=EmailTemplateListResponse)
def list_email_templates(
    search: Optional[str] = Query(default=None),
    template_type: Optional[str] = Query(default=None),
    track: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_email_templates(
        store,
        search=search,
        template_type=template_type,
        track=track,
        page=page,
        page_size=page_size
    )


@router.post("/email-templates", response_model=EmailTemplateResponse, status_code=201)
def create_email_template(
    body: EmailTemplateCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_email_template(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Template code already exists")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/email-templates/{template_id}", response_model=EmailTemplateResponse)
def get_email_template(
    template_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    template = core.get_email_template(store, template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Email template not found")
    return template


@router.put("/email-templates/{template_id}", response_model=EmailTemplateResponse)
def update_email_template(
    template_id: str,
    body: EmailTemplateUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_email_template(store, template_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Email template not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/email-templates/{template_id}", status_code=204)
def delete_email_template(
    template_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_email_template(store, template_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Email template not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/segment-distribution", response_model=List[SegmentDistribution])
def get_segment_distribution(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_segment_distribution(store)


@router.get("/dashboard/recent-leads", response_model=List[LeadResponse])
def get_recent_leads(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_leads(store, limit)