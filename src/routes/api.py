from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    Guest, GuestCreateRequest, GuestUpdateRequest,
    Reservation, ReservationCreateRequest, CheckInRequest, CheckOutRequest, CheckOutResponse,
    BillingAccount, Charge, ChargeCreateRequest,
    Invoice, InvoiceCreateRequest, SendInvoiceRequest,
    Payment, PaymentCreateRequest
)
from src.services import core

router = APIRouter()

# Guest endpoints
@router.get("/guests")
def get_guests(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_guests(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/guests", response_model=Guest, status_code=201)
def create_guest(
    body: GuestCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_guest(store, body)

@router.get("/guests/{guest_id}", response_model=Guest)
def get_guest(
    guest_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    guest = core.get_guest(store, guest_id)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    return guest

@router.put("/guests/{guest_id}", response_model=Guest)
def update_guest(
    guest_id: str,
    body: GuestUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    guest = core.update_guest(store, guest_id, body)
    if not guest:
        raise HTTPException(status_code=404, detail="Guest not found")
    return guest

@router.post("/guests/{guest_id}/checkin", response_model=Reservation)
def checkin_guest(
    guest_id: str,
    body: CheckInRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.checkin_guest(store, guest_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Guest or reservation not found")
    return result

@router.post("/guests/{guest_id}/checkout", response_model=CheckOutResponse)
def checkout_guest(
    guest_id: str,
    body: CheckOutRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.checkout_guest(store, guest_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Guest or active reservation not found")
    return result

# Reservation endpoints
@router.get("/reservations")
def get_reservations(
    status: Optional[str] = Query(default=None),
    check_in_date: Optional[date] = Query(default=None),
    check_out_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reservations(
        store, 
        status=status, 
        check_in_date=check_in_date, 
        check_out_date=check_out_date, 
        page=page, 
        page_size=page_size
    )

@router.post("/reservations", response_model=Reservation, status_code=201)
def create_reservation(
    body: ReservationCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_reservation(store, body)

@router.get("/reservations/{reservation_id}", response_model=Reservation)
def get_reservation(
    reservation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    reservation = core.get_reservation(store, reservation_id)
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation

# Billing account endpoints
@router.get("/billing-accounts")
def get_billing_accounts(
    guest_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_billing_accounts(store, guest_id=guest_id, status=status, page=page, page_size=page_size)

@router.get("/billing-accounts/{account_id}", response_model=BillingAccount)
def get_billing_account(
    account_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.get_billing_account(store, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Billing account not found")
    return account

# Charge endpoints
@router.get("/billing-accounts/{account_id}/charges")
def get_charges(
    account_id: str,
    charge_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_billing_account(store, account_id):
        raise HTTPException(status_code=404, detail="Billing account not found")
    return core.get_charges(store, account_id, charge_type=charge_type, page=page, page_size=page_size)

@router.post("/billing-accounts/{account_id}/charges", response_model=Charge, status_code=201)
def create_charge(
    account_id: str,
    body: ChargeCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_billing_account(store, account_id):
        raise HTTPException(status_code=404, detail="Billing account not found")
    return core.create_charge(store, account_id, body)

# Invoice endpoints
@router.get("/invoices")
def get_invoices(
    billing_account_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_invoices(store, billing_account_id=billing_account_id, status=status, page=page, page_size=page_size)

@router.post("/invoices", response_model=Invoice, status_code=201)
def create_invoice(
    body: InvoiceCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_invoice(store, body)

@router.get("/invoices/{invoice_id}", response_model=Invoice)
def get_invoice(
    invoice_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.get_invoice(store, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.post("/invoices/{invoice_id}/send")
def send_invoice(
    invoice_id: str,
    body: SendInvoiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.send_invoice(store, invoice_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return result

# Payment endpoints
@router.get("/payments")
def get_payments(
    billing_account_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(store, billing_account_id=billing_account_id, status=status, page=page, page_size=page_size)

@router.post("/payments", response_model=Payment, status_code=201)
def create_payment(
    body: PaymentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_payment(store, body)

@router.get("/payments/{payment_id}", response_model=Payment)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment