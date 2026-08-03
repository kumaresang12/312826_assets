from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    HealthResponse, CloudAccountRequest, CloudAccountResponse, CloudAccountUpdate,
    CloudAccountListResponse, CostDataListResponse, CostAlertRequest, 
    CostAlertResponse, CostAlertUpdate, CostAlertListResponse,
    DashboardSummaryResponse, AlertResolutionRequest
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

# Cloud Accounts
@router.get("/cloud-accounts", response_model=CloudAccountListResponse)
def get_cloud_accounts(
    provider: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_cloud_accounts(store, provider=provider, status=status, page=page, page_size=page_size)

@router.post("/cloud-accounts", response_model=CloudAccountResponse, status_code=201)
def create_cloud_account(
    body: CloudAccountRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_cloud_account(store, body)

@router.get("/cloud-accounts/{id}", response_model=CloudAccountResponse)
def get_cloud_account(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.get_cloud_account(store, id)
    if not account:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    return account

@router.put("/cloud-accounts/{id}", response_model=CloudAccountResponse)
def update_cloud_account(
    id: str,
    body: CloudAccountRequest,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.update_cloud_account(store, id, body)
    if not account:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    return account

@router.delete("/cloud-accounts/{id}", status_code=204)
def delete_cloud_account(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_cloud_account(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    return Response(status_code=204)

# Cost Data
@router.get("/cost-data", response_model=CostDataListResponse)
def get_cost_data(
    account_id: Optional[str] = Query(None),
    provider: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    group_by: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_cost_data(
        store, account_id=account_id, provider=provider,
        date_from=date_from, date_to=date_to, group_by=group_by,
        page=page, page_size=page_size
    )

@router.get("/cost-data/export")
def export_cost_data(
    account_id: Optional[str] = Query(None),
    provider: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    format: str = Query("csv"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.export_cost_data(
        store, account_id=account_id, provider=provider,
        date_from=date_from, date_to=date_to, format=format
    )

# Cost Alerts
@router.get("/cost-alerts", response_model=CostAlertListResponse)
def get_cost_alerts(
    account_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_cost_alerts(
        store, account_id=account_id, status=status, severity=severity,
        page=page, page_size=page_size
    )

@router.post("/cost-alerts", response_model=CostAlertResponse, status_code=201)
def create_cost_alert(
    body: CostAlertRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_cost_alert(store, body)

@router.get("/cost-alerts/{id}", response_model=CostAlertResponse)
def get_cost_alert(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    alert = core.get_cost_alert(store, id)
    if not alert:
        raise HTTPException(status_code=404, detail="Cost alert not found")
    return alert

@router.put("/cost-alerts/{id}", response_model=CostAlertResponse)
def update_cost_alert(
    id: str,
    body: CostAlertRequest,
    store: dict[str, Any] = Depends(get_store)
):
    alert = core.update_cost_alert(store, id, body)
    if not alert:
        raise HTTPException(status_code=404, detail="Cost alert not found")
    return alert

@router.delete("/cost-alerts/{id}", status_code=204)
def delete_cost_alert(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_cost_alert(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Cost alert not found")
    return Response(status_code=204)

@router.post("/cost-alerts/{id}/resolve", response_model=CostAlertResponse)
def resolve_cost_alert(
    id: str,
    body: AlertResolutionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    alert = core.resolve_cost_alert(store, id, body.resolution_notes)
    if not alert:
        raise HTTPException(status_code=404, detail="Cost alert not found")
    return alert

# Dashboard
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    period: str = Query("current_month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, period=period)