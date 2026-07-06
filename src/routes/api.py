from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse, 
    CustomerStatusUpdate, CustomerListResponse, SendOTPRequest, 
    SendOTPResponse, VerifyOTPRequest, VerifyOTPResponse, 
    ResendOTPRequest, ResendOTPResponse, SettingsUpdateRequest, 
    SettingsResponse, DashboardStats
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer Management
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_customers(store, search, status, sort_by, order, page, page_size)

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.patch("/customers/{id}/status", response_model=CustomerResponse)
def update_customer_status(
    id: str,
    body: CustomerStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer_status(store, id, body.status, body.reason)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# OTP Management
@router.post("/otp/send", response_model=SendOTPResponse, status_code=201)
def send_otp(
    body: SendOTPRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.send_otp(store, body.phone_number, body.customer_id)

@router.post("/otp/verify", response_model=VerifyOTPResponse)
def verify_otp(
    body: VerifyOTPRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.verify_otp(store, body.session_id, body.otp_code)

@router.post("/otp/resend", response_model=ResendOTPResponse)
def resend_otp(
    body: ResendOTPRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.resend_otp(store, body.session_id)

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)

# Settings
@router.get("/settings", response_model=SettingsResponse)
def get_settings(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_settings(store)

@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_settings(store, body)