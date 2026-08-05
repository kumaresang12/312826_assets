from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ProcurementRequestCreate, ProcurementRequestUpdate, ProcurementRequestResponse,
    PaginatedProcurementRequests,
    ApprovalDecision, ApprovalResponse, PaginatedApprovals,
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse,
    PaginatedPurchaseOrders, DeliveryReceipt,
    VendorCreate, VendorUpdate, VendorResponse, PaginatedVendors,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Procurement Requests
@router.get("/procurement-requests", response_model=PaginatedProcurementRequests)
def list_procurement_requests(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_procurement_requests(
        store, search=search, status=status, category=category,
        priority=priority, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/procurement-requests", response_model=ProcurementRequestResponse, status_code=201)
def create_procurement_request(
    body: ProcurementRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_procurement_request(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/procurement-requests/{id}", response_model=ProcurementRequestResponse)
def get_procurement_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_procurement_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Procurement request not found")
    return result


@router.put("/procurement-requests/{id}", response_model=ProcurementRequestResponse)
def update_procurement_request(
    id: str,
    body: ProcurementRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_procurement_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Procurement request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/procurement-requests/{id}", status_code=204)
def delete_procurement_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_procurement_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Procurement request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


@router.post("/procurement-requests/{id}/submit", response_model=ProcurementRequestResponse)
def submit_procurement_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_procurement_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Procurement request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Approvals
@router.get("/approvals", response_model=PaginatedApprovals)
def list_approvals(
    status: Optional[str] = Query(default=None),
    approver_email: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_approvals(
        store, status=status, approver_email=approver_email,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_approval(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Purchase Orders
@router.get("/purchase-orders", response_model=PaginatedPurchaseOrders)
def list_purchase_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    vendor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_purchase_orders(
        store, search=search, status=status, vendor_id=vendor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/purchase-orders", response_model=PurchaseOrderResponse, status_code=201)
def create_purchase_order(
    body: PurchaseOrderCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_purchase_order(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def get_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_purchase_order(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return result


@router.put("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def update_purchase_order(
    id: str,
    body: PurchaseOrderUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_purchase_order(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/purchase-orders/{id}/send", response_model=PurchaseOrderResponse)
def send_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.send_purchase_order(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/purchase-orders/{id}/receive", response_model=PurchaseOrderResponse)
def receive_purchase_order(
    id: str,
    body: DeliveryReceipt,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.receive_purchase_order(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Vendors
@router.get("/vendors", response_model=PaginatedVendors)
def list_vendors(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_vendors(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(
    body: VendorCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_vendor(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/vendors/{id}", response_model=VendorResponse)
def get_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_vendor(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.put("/vendors/{id}", response_model=VendorResponse)
def update_vendor(
    id: str,
    body: VendorUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_vendor(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/vendors/{id}", status_code=204)
def delete_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_vendor(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)