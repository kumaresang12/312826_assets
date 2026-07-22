from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    CreateBookingRequest, UpdateBookingRequest, BookingResponse, UpdateBookingStatusRequest,
    CreateCustomerRequest, UpdateCustomerRequest, CustomerResponse,
    CreatePricingRuleRequest, UpdatePricingRuleRequest, PricingRuleResponse,
    PricingEstimateRequest, PricingEstimateResponse
)
from src.services import core

router = APIRouter()

# Booking endpoints
@router.get("/bookings")
def get_bookings(
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    reference_number: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_bookings(
        store, status=status, customer_id=customer_id, reference_number=reference_number,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/bookings", response_model=BookingResponse, status_code=201)
def create_booking(
    body: CreateBookingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_booking(store, body)

@router.get("/bookings/{id}", response_model=BookingResponse)
def get_booking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.get_booking(store, id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.put("/bookings/{id}", response_model=BookingResponse)
def update_booking(
    id: str,
    body: UpdateBookingRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.update_booking(store, id, body)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.delete("/bookings/{id}", status_code=204)
def delete_booking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_booking(store, id):
        raise HTTPException(status_code=404, detail="Booking not found")

@router.patch("/bookings/{id}/status", response_model=BookingResponse)
def update_booking_status(
    id: str,
    body: UpdateBookingStatusRequest,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.update_booking_status(store, id, body.status, body.notes)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

# Pricing endpoints
@router.post("/pricing/estimate", response_model=PricingEstimateResponse)
def calculate_pricing_estimate(
    body: PricingEstimateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.calculate_pricing_estimate(store, body)

# Customer endpoints
@router.get("/customers")
def get_customers(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, status=status, search=search, page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CreateCustomerRequest,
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
    body: UpdateCustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Pricing Rules endpoints
@router.get("/pricing-rules")
def get_pricing_rules(
    rule_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pricing_rules(
        store, rule_type=rule_type, is_active=is_active, page=page, page_size=page_size
    )

@router.post("/pricing-rules", response_model=PricingRuleResponse, status_code=201)
def create_pricing_rule(
    body: CreatePricingRuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_pricing_rule(store, body)

@router.get("/pricing-rules/{id}", response_model=PricingRuleResponse)
def get_pricing_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    rule = core.get_pricing_rule(store, id)
    if not rule:
        raise HTTPException(status_code=404, detail="Pricing rule not found")
    return rule

@router.put("/pricing-rules/{id}", response_model=PricingRuleResponse)
def update_pricing_rule(
    id: str,
    body: UpdatePricingRuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    rule = core.update_pricing_rule(store, id, body)
    if not rule:
        raise HTTPException(status_code=404, detail="Pricing rule not found")
    return rule

@router.delete("/pricing-rules/{id}", status_code=204)
def delete_pricing_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_pricing_rule(store, id):
        raise HTTPException(status_code=404, detail="Pricing rule not found")