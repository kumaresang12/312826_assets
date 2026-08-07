from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Campaign, CampaignCreate, CampaignUpdate,
    Lead, LeadCreate, LeadUpdate,
    SalesAlert, SalesAlertCreate, SalesAlertUpdate
)
from src.services import core

router = APIRouter()

# Campaign routes
@router.get("/campaigns")
def get_campaigns(
    status: Optional[str] = Query(None, regex="^(draft|active|paused|completed)$"),
    type: Optional[str] = Query(None, regex="^(welcome|nurture|scoring|alert)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_campaigns(store, status=status, type=type, page=page, page_size=page_size)

@router.post("/campaigns", response_model=Campaign, status_code=201)
def create_campaign(
    body: CampaignCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_campaign(store, body)

@router.get("/campaigns/{id}", response_model=Campaign)
def get_campaign(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    campaign = core.get_campaign(store, id)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign

@router.put("/campaigns/{id}", response_model=Campaign)
def update_campaign(
    id: str,
    body: CampaignUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    campaign = core.update_campaign(store, id, body)
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign

@router.delete("/campaigns/{id}", status_code=204)
def delete_campaign(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_campaign(store, id):
        raise HTTPException(status_code=404, detail="Campaign not found")

# Lead routes
@router.get("/leads")
def get_leads(
    status: Optional[str] = Query(None, regex="^(inquiry|marketing_engaged|mql|sal|sql|sales_engaged)$"),
    score_min: Optional[int] = Query(None, ge=0),
    score_max: Optional[int] = Query(None, ge=0),
    territory: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leads(
        store, 
        status=status, 
        score_min=score_min, 
        score_max=score_max,
        territory=territory,
        page=page, 
        page_size=page_size
    )

@router.post("/leads", response_model=Lead, status_code=201)
def create_lead(
    body: LeadCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_lead(store, body)

@router.get("/leads/{id}", response_model=Lead)
def get_lead(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    lead = core.get_lead(store, id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.put("/leads/{id}", response_model=Lead)
def update_lead(
    id: str,
    body: LeadUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    lead = core.update_lead(store, id, body)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.delete("/leads/{id}", status_code=204)
def delete_lead(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_lead(store, id):
        raise HTTPException(status_code=404, detail="Lead not found")

# Sales Alert routes
@router.get("/sales-alerts")
def get_sales_alerts(
    status: Optional[str] = Query(None, regex="^(pending|sent|acknowledged|failed)$"),
    alert_type: Optional[str] = Query(None, regex="^(demo_request|email_reply|high_score|pricing_visit|high_value_account)$"),
    territory: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sales_alerts(
        store,
        status=status,
        alert_type=alert_type,
        territory=territory,
        page=page,
        page_size=page_size
    )

@router.post("/sales-alerts", response_model=SalesAlert, status_code=201)
def create_sales_alert(
    body: SalesAlertCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_sales_alert(store, body)

@router.get("/sales-alerts/{id}", response_model=SalesAlert)
def get_sales_alert(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    alert = core.get_sales_alert(store, id)
    if not alert:
        raise HTTPException(status_code=404, detail="Sales alert not found")
    return alert

@router.put("/sales-alerts/{id}", response_model=SalesAlert)
def update_sales_alert(
    id: str,
    body: SalesAlertUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    alert = core.update_sales_alert(store, id, body)
    if not alert:
        raise HTTPException(status_code=404, detail="Sales alert not found")
    return alert