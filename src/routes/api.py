from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    PurchaseRequestCreate, PurchaseRequestUpdate, PurchaseRequestResponse,
    ApprovalDecision, ApprovalResponse, 
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse,
    VendorCreate, VendorUpdate, VendorResponse,
    PaginatedPurchaseRequestResponse, PaginatedApprovalResponse,
    PaginatedPurchaseOrderResponse, PaginatedVendorResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Purchase Requests
@router.get("/purchase-requests", response_model=PaginatedPurchaseRequestResponse)
def get_purchase_requests(
    status: Optional[str] = Query(None),
    requester_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    min_amount: Optional[float] = Query(None, ge=0),
    max_amount: Optional[float] = Query(None, ge=0),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_purchase_requests(
        store, status=status, requester_id=requester_id, category=category,
        min_amount=min_amount, max_amount=max_amount, page=page, page_size=page_size
    )

@router.post("/purchase-requests", response_model=PurchaseRequestResponse, status_code=201)
def create_purchase_request(
    body: PurchaseRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_purchase_request(store, body)

@router.get("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def get_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    pr = core.get_purchase_request(store, id)
    if not pr:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return pr

@router.put("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def update_purchase_request(
    id: str,
    body: PurchaseRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    pr = core.update_purchase_request(store, id, body)
    if not pr:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return pr

@router.delete("/purchase-requests/{id}", status_code=204)
def delete_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_purchase_request(store, id):
        raise HTTPException(status_code=404, detail="Purchase request not found")

@router.post("/purchase-requests/{id}/submit", response_model=PurchaseRequestResponse)
def submit_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    pr = core.submit_purchase_request(store, id)
    if not pr:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return pr

# Approvals
@router.get("/approvals", response_model=PaginatedApprovalResponse)
def get_approvals(
    status: Optional[str] = Query(None),
    approver_id: Optional[str] = Query(None),
    approval_tier: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store, status=status, approver_id=approver_id, approval_tier=approval_tier,
        page=page, page_size=page_size
    )

@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.get_approval(store, id)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.approve_request(store, id, body.comments)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.reject_request(store, id, body.comments)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

# Purchase Orders
@router.get("/purchase-orders", response_model=PaginatedPurchaseOrderResponse)
def get_purchase_orders(
    status: Optional[str] = Query(None),
    vendor_id: Optional[str] = Query(None),
    po_number: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_purchase_orders(
        store, status=status, vendor_id=vendor_id, po_number=po_number,
        page=page, page_size=page_size
    )

@router.post("/purchase-orders", response_model=PurchaseOrderResponse, status_code=201)
def create_purchase_order(
    body: PurchaseOrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_purchase_order(store, body)

@router.get("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def get_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    po = core.get_purchase_order(store, id)
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return po

@router.put("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def update_purchase_order(
    id: str,
    body: PurchaseOrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    po = core.update_purchase_order(store, id, body)
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return po

# Vendors
@router.get("/vendors", response_model=PaginatedVendorResponse)
def get_vendors(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_vendors(
        store, status=status, category=category, search=search,
        page=page, page_size=page_size
    )

@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(
    body: VendorCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vendor(store, body)

@router.get("/vendors/{id}", response_model=VendorResponse)
def get_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    vendor = core.get_vendor(store, id)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

@router.put("/vendors/{id}", response_model=VendorResponse)
def update_vendor(
    id: str,
    body: VendorUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    vendor = core.update_vendor(store, id, body)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

@router.delete("/vendors/{id}", status_code=204)
def delete_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_vendor(store, id):
        raise HTTPException(status_code=404, detail="Vendor not found")