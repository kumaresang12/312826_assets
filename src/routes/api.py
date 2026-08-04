from fastapi import APIRouter, Depends, HTTPException, Query, Request
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    WebinarRequest, WebinarResponse, WebinarListResponse, WebinarUpdate,
    RegistrationRequest, RegistrationResponse, RegistrationListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Webinar endpoints
@router.get("/webinars", response_model=WebinarListResponse)
def get_webinars(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_webinars(store, status=status, search=search, page=page, page_size=page_size)
    return {
        "data": result["webinars"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/webinars", response_model=WebinarResponse, status_code=201)
def create_webinar(
    body: WebinarRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_webinar(store, body)

@router.get("/webinars/{id}", response_model=WebinarResponse)
def get_webinar(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    webinar = core.get_webinar(store, id)
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar not found")
    return webinar

@router.put("/webinars/{id}", response_model=WebinarResponse)
def update_webinar(
    id: str,
    body: WebinarRequest,
    store: dict[str, Any] = Depends(get_store)
):
    webinar = core.update_webinar(store, id, body)
    if not webinar:
        raise HTTPException(status_code=404, detail="Webinar not found")
    return webinar

@router.delete("/webinars/{id}", status_code=204)
def delete_webinar(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_webinar(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Webinar not found")

# Registration endpoints
@router.get("/registrations", response_model=RegistrationListResponse)
def get_registrations(
    webinar_id: Optional[str] = Query(default=None),
    email: Optional[str] = Query(default=None, max_length=254),
    language: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_registrations(
        store, 
        webinar_id=webinar_id,
        email=email,
        language=language,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["registrations"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(
    request: Request,
    body: RegistrationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Extract IP address and user agent from request
    ip_address = request.client.host if request.client else "127.0.0.1"
    user_agent = request.headers.get("user-agent", "Unknown")
    
    return core.create_registration(store, body, ip_address, user_agent)

@router.get("/registrations/{id}", response_model=RegistrationResponse)
def get_registration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    registration = core.get_registration(store, id)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")
    return registration

@router.delete("/registrations/{id}", status_code=204)
def delete_registration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_registration(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Registration not found")

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)