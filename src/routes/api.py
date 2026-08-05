from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    InventoryItemRequest, InventoryItemUpdate, InventoryItemResponse, InventoryItemListResponse,
    PurchaseRequestRequest, PurchaseRequestUpdate, PurchaseRequestResponse, PurchaseRequestListResponse,
    WarehouseReceiptRequest, WarehouseReceiptUpdate, WarehouseReceiptResponse, WarehouseReceiptListResponse,
    DashboardStatsResponse, ApprovalRequest, RejectionRequest
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Inventory Items
@router.get("/inventory-items", response_model=InventoryItemListResponse)
def get_inventory_items(
    sku_code: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    classification: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_inventory_items(
        store, sku_code=sku_code, status=status, classification=classification,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/inventory-items", response_model=InventoryItemResponse, status_code=201)
def create_inventory_item(
    body: InventoryItemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_inventory_item(store, body)

@router.get("/inventory-items/{id}", response_model=InventoryItemResponse)
def get_inventory_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.get_inventory_item(store, id)
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return item

@router.put("/inventory-items/{id}", response_model=InventoryItemResponse)
def update_inventory_item(
    id: str,
    body: InventoryItemRequest,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.update_inventory_item(store, id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return item

@router.delete("/inventory-items/{id}", status_code=204)
def delete_inventory_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_inventory_item(store, id):
        raise HTTPException(status_code=404, detail="Inventory item not found")

# Purchase Requests
@router.get("/purchase-requests", response_model=PurchaseRequestListResponse)
def get_purchase_requests(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    approver_id: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_purchase_requests(
        store, status=status, priority=priority, approver_id=approver_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/purchase-requests", response_model=PurchaseRequestResponse, status_code=201)
def create_purchase_request(
    body: PurchaseRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_purchase_request(store, body)

@router.get("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def get_purchase_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_purchase_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return request

@router.put("/purchase-requests/{id}", response_model=PurchaseRequestResponse)
def update_purchase_request(
    id: str,
    body: PurchaseRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_purchase_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return request

@router.post("/purchase-requests/{id}/approve", response_model=PurchaseRequestResponse)
def approve_purchase_request(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.approve_purchase_request(store, id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return request

@router.post("/purchase-requests/{id}/reject", response_model=PurchaseRequestResponse)
def reject_purchase_request(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.reject_purchase_request(store, id, body.reason)
    if not request:
        raise HTTPException(status_code=404, detail="Purchase request not found")
    return request

# Warehouse Receipts
@router.get("/warehouse-receipts", response_model=WarehouseReceiptListResponse)
def get_warehouse_receipts(
    status: Optional[str] = Query(None),
    purchase_request_id: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_warehouse_receipts(
        store, status=status, purchase_request_id=purchase_request_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/warehouse-receipts", response_model=WarehouseReceiptResponse, status_code=201)
def create_warehouse_receipt(
    body: WarehouseReceiptRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_warehouse_receipt(store, body)

@router.get("/warehouse-receipts/{id}", response_model=WarehouseReceiptResponse)
def get_warehouse_receipt(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    receipt = core.get_warehouse_receipt(store, id)
    if not receipt:
        raise HTTPException(status_code=404, detail="Warehouse receipt not found")
    return receipt

@router.put("/warehouse-receipts/{id}", response_model=WarehouseReceiptResponse)
def update_warehouse_receipt(
    id: str,
    body: WarehouseReceiptRequest,
    store: dict[str, Any] = Depends(get_store)
):
    receipt = core.update_warehouse_receipt(store, id, body)
    if not receipt:
        raise HTTPException(status_code=404, detail="Warehouse receipt not found")
    return receipt

# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)