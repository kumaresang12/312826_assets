from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PurchaseRequestCreate, PurchaseRequestUpdate, PurchaseRequestResponse, PurchaseRequestListResponse,
    VendorCreate, VendorUpdate, VendorResponse, VendorListResponse,
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PurchaseOrderListResponse,
    CostCenterCreate, CostCenterUpdate, CostCenterResponse, CostCenterListResponse,
    ApprovalAction, AcknowledgeInput, GoodsReceiptCreate
)
from src.services import core

router = APIRouter()


# Purchase Request Endpoints
@router.get("/purchase-requests", response_model=PurchaseRequestListResponse)
def list_purchase_requests(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    request_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    cost_center_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_purchase_requests(
        store,
        search=search,
        status=status,
        request_type=request_type,
        priority=priority,
        cost_center_id=cost_center_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/purchase-requests", response_model=PurchaseRequestResponse, status_code=201)
def create_purchase_request(
    body: PurchaseRequestCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_purchase_request(store, body)
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def get_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_purchase_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return result


@router.put("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def update_purchase_request(
    id: str,
    body: PurchaseRequestUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_purchase_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/purchase-requests/{id}", status_code=204)
def delete_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_purchase_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None


@router.post("/purchase-requests/{id}/submit", response_model=PurchaseRequestResponse)
def submit_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_purchase_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.post("/purchase-requests/{id}/approve", response_model=PurchaseRequestResponse)
def approve_purchase_request(
    id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_purchase_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.post("/purchase-requests/{id}/reject", response_model=PurchaseRequestResponse)
def reject_purchase_request(
    id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_purchase_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


# Vendor Endpoints
@router.get("/vendors", response_model=VendorListResponse)
def list_vendors(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    compliance_tier: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_vendors(
        store,
        search=search,
        status=status,
        compliance_tier=compliance_tier,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(
    body: VendorCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_vendor(store, body)


@router.get("/vendors/{id}", response_model=VendorResponse)
def get_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_vendor(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.put("/vendors/{id}", response_model=VendorResponse)
def update_vendor(
    id: str,
    body: VendorUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_vendor(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.delete("/vendors/{id}", status_code=204)
def delete_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_vendor(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None


# Purchase Order Endpoints
@router.get("/purchase-orders", response_model=PurchaseOrderListResponse)
def list_purchase_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    vendor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_purchase_orders(
        store,
        search=search,
        status=status,
        vendor_id=vendor_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/purchase-orders", response_model=PurchaseOrderResponse, status_code=201)
def create_purchase_order(
    body: PurchaseOrderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_purchase_order(store, body)
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def get_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_purchase_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return result


@router.put("/purchase-orders/{id}", response_model=PurchaseOrderResponse)
def update_purchase_order(
    id: str,
    body: PurchaseOrderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_purchase_order(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/purchase-orders/{id}", status_code=204)
def delete_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_purchase_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None


@router.post("/purchase-orders/{id}/issue", response_model=PurchaseOrderResponse)
def issue_purchase_order(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.issue_purchase_order(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.post("/purchase-orders/{id}/acknowledge", response_model=PurchaseOrderResponse)
def acknowledge_purchase_order(
    id: str,
    body: AcknowledgeInput,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.acknowledge_purchase_order(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.post("/purchase-orders/{id}/receive", response_model=PurchaseOrderResponse)
def receive_purchase_order(
    id: str,
    body: GoodsReceiptCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.receive_purchase_order(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


# Cost Center Endpoints
@router.get("/cost-centers", response_model=CostCenterListResponse)
def list_cost_centers(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_cost_centers(
        store,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/cost-centers", response_model=CostCenterResponse, status_code=201)
def create_cost_center(
    body: CostCenterCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_cost_center(store, body)
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/cost-centers/{id}", response_model=CostCenterResponse)
def get_cost_center(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_cost_center(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cost center not found")
    return result


@router.put("/cost-centers/{id}", response_model=CostCenterResponse)
def update_cost_center(
    id: str,
    body: CostCenterUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_cost_center(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Cost center not found")
    return result


@router.delete("/cost-centers/{id}", status_code=204)
def delete_cost_center(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_cost_center(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cost center not found")
    if "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None