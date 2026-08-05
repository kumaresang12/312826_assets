from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import datetime

from src.database import get_store
from src.schemas import (
    PartnerCreate, PartnerUpdate, PartnerResponse, PaginatedPartnerResponse,
    CustomerOnboardRequest, CustomerOnboardResponse, CustomerUpdate, CustomerResponse, PaginatedCustomerResponse,
    WebhookCreate, WebhookUpdate, WebhookResponse, PaginatedWebhookResponse, WebhookTestResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Partner endpoints
@router.get("/partners", response_model=PaginatedPartnerResponse)
def list_partners(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_partners(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/partners", response_model=PartnerResponse, status_code=201)
def create_partner(body: PartnerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_partner(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/partners/{partner_id}", response_model=PartnerResponse)
def get_partner(partner_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_partner(store, partner_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Partner not found")
    return result


@router.put("/partners/{partner_id}", response_model=PartnerResponse)
def update_partner(partner_id: str, body: PartnerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_partner(store, partner_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Partner not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/partners/{partner_id}", status_code=204)
def delete_partner(partner_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_partner(store, partner_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Partner not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Customer endpoints
@router.get("/customers", response_model=PaginatedCustomerResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    partner_id: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_customers(
        store,
        search=search,
        partner_id=partner_id,
        verification_status=verification_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/customers/onboard", response_model=CustomerOnboardResponse, status_code=201)
def onboard_customer(body: CustomerOnboardRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.onboard_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


# Webhook endpoints
@router.get("/webhooks", response_model=PaginatedWebhookResponse)
def list_webhooks(
    partner_id: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_webhooks(
        store,
        partner_id=partner_id,
        event_type=event_type,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/webhooks", response_model=WebhookResponse, status_code=201)
def create_webhook(body: WebhookCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_webhook(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/webhooks/{webhook_id}", response_model=WebhookResponse)
def get_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_webhook(store, webhook_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return result


@router.put("/webhooks/{webhook_id}", response_model=WebhookResponse)
def update_webhook(webhook_id: str, body: WebhookUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_webhook(store, webhook_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Webhook not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/webhooks/{webhook_id}", status_code=204)
def delete_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_webhook(store, webhook_id)
    if not result:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return None


@router.post("/webhooks/{webhook_id}/test", response_model=WebhookTestResponse)
def test_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_webhook(store, webhook_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)