from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    OrderRequest, OrderUpdateRequest, OrderResponse, OrderListResponse, OrderStatusUpdate,
    PaymentRequest, PaymentResponse, PaymentListResponse, PaymentRefundRequest
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer Routes
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, status=status, sort_by=sort_by, 
        order=order, page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.delete("/customers/{id}", status_code=204)
def delete_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_customer(store, id):
        raise HTTPException(status_code=404, detail="Customer not found")

# Order Routes
@router.get("/orders", response_model=OrderListResponse)
def get_orders(
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_orders(
        store, status=status, customer_id=customer_id, start_date=start_date,
        end_date=end_date, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(body: OrderRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_order(store, body)

@router.get("/orders/{id}", response_model=OrderResponse)
def get_order(id: str, store: dict[str, Any] = Depends(get_store)):
    order = core.get_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.put("/orders/{id}", response_model=OrderResponse)
def update_order(id: str, body: OrderUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.delete("/orders/{id}", status_code=204)
def delete_order(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_order(store, id):
        raise HTTPException(status_code=404, detail="Order not found")

@router.patch("/orders/{id}/status", response_model=OrderResponse)
def update_order_status(id: str, body: OrderStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    order = core.update_order_status(store, id, body.status)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    order_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store, order_id=order_id, status=status, payment_method=payment_method,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_payment(store, body)

@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

@router.post("/payments/{id}/refund", response_model=PaymentResponse)
def refund_payment(id: str, body: PaymentRefundRequest, store: dict[str, Any] = Depends(get_store)):
    payment = core.refund_payment(store, id, body.amount, body.reason)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment