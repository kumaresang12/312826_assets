from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    FarmerRequest, FarmerUpdate, FarmerResponse, FarmerListResponse,
    CropRequest, CropUpdate, CropResponse, CropListResponse,
    ProcurementOrderRequest, ProcurementOrderUpdate, ProcurementOrderResponse, ProcurementOrderListResponse,
    OTPVerification, RejectionReason
)
from src.services import core
from fastapi.responses import Response

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Farmer endpoints
@router.get("/farmers", response_model=FarmerListResponse)
def get_farmers(
    search: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_farmers(
        store,
        search=search,
        location=location,
        verification_status=verification_status,
        page=page,
        page_size=page_size
    )

@router.post("/farmers", response_model=FarmerResponse, status_code=201)
def create_farmer(
    body: FarmerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_farmer(store, body)

@router.get("/farmers/{id}", response_model=FarmerResponse)
def get_farmer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    farmer = core.get_farmer(store, id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    return farmer

@router.put("/farmers/{id}", response_model=FarmerResponse)
def update_farmer(
    id: str,
    body: FarmerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    farmer = core.update_farmer(store, id, body)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    return farmer

@router.delete("/farmers/{id}", status_code=204)
def delete_farmer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_farmer(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Farmer not found")
    return Response(status_code=204)

@router.post("/farmers/{id}/verify", response_model=FarmerResponse)
def verify_farmer(
    id: str,
    body: OTPVerification,
    store: dict[str, Any] = Depends(get_store)
):
    farmer = core.verify_farmer(store, id, body.otp_code)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    if farmer.get("error"):
        raise HTTPException(status_code=400, detail=farmer["error"])
    return farmer

# Crop endpoints
@router.get("/crops", response_model=CropListResponse)
def get_crops(
    search: Optional[str] = Query(default=None),
    crop_type: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    quality_grade: Optional[str] = Query(default=None),
    certification_status: Optional[str] = Query(default=None),
    farmer_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_crops(
        store,
        search=search,
        crop_type=crop_type,
        location=location,
        min_price=min_price,
        max_price=max_price,
        quality_grade=quality_grade,
        certification_status=certification_status,
        farmer_id=farmer_id,
        page=page,
        page_size=page_size
    )

@router.post("/crops", response_model=CropResponse, status_code=201)
def create_crop(
    body: CropRequest,
    store: dict[str, Any] = Depends(get_store)
):
    crop = core.create_crop(store, body)
    if crop.get("error"):
        raise HTTPException(status_code=400, detail=crop["error"])
    return crop

@router.get("/crops/{id}", response_model=CropResponse)
def get_crop(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    crop = core.get_crop(store, id)
    if not crop:
        raise HTTPException(status_code=404, detail="Crop not found")
    return crop

@router.put("/crops/{id}", response_model=CropResponse)
def update_crop(
    id: str,
    body: CropRequest,
    store: dict[str, Any] = Depends(get_store)
):
    crop = core.update_crop(store, id, body)
    if not crop:
        raise HTTPException(status_code=404, detail="Crop not found")
    if crop.get("error"):
        raise HTTPException(status_code=400, detail=crop["error"])
    return crop

@router.delete("/crops/{id}", status_code=204)
def delete_crop(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_crop(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Crop not found")
    return Response(status_code=204)

# Procurement Order endpoints
@router.get("/procurement-orders", response_model=ProcurementOrderListResponse)
def get_procurement_orders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    farmer_id: Optional[str] = Query(default=None),
    crop_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_procurement_orders(
        store,
        search=search,
        status=status,
        farmer_id=farmer_id,
        crop_id=crop_id,
        page=page,
        page_size=page_size
    )

@router.post("/procurement-orders", response_model=ProcurementOrderResponse, status_code=201)
def create_procurement_order(
    body: ProcurementOrderRequest,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.create_procurement_order(store, body)
    if order.get("error"):
        raise HTTPException(status_code=400, detail=order["error"])
    return order

@router.get("/procurement-orders/{id}", response_model=ProcurementOrderResponse)
def get_procurement_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.get_procurement_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    return order

@router.put("/procurement-orders/{id}", response_model=ProcurementOrderResponse)
def update_procurement_order(
    id: str,
    body: ProcurementOrderRequest,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.update_procurement_order(store, id, body)
    if not order:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    if order.get("error"):
        raise HTTPException(status_code=400, detail=order["error"])
    return order

@router.delete("/procurement-orders/{id}", status_code=204)
def delete_procurement_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_procurement_order(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    return Response(status_code=204)

@router.post("/procurement-orders/{id}/accept", response_model=ProcurementOrderResponse)
def accept_procurement_order(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.accept_procurement_order(store, id)
    if not order:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    if order.get("error"):
        raise HTTPException(status_code=400, detail=order["error"])
    return order

@router.post("/procurement-orders/{id}/reject", response_model=ProcurementOrderResponse)
def reject_procurement_order(
    id: str,
    body: RejectionReason,
    store: dict[str, Any] = Depends(get_store)
):
    order = core.reject_procurement_order(store, id, body.reason)
    if not order:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    if order.get("error"):
        raise HTTPException(status_code=400, detail=order["error"])
    return order

@router.get("/procurement-orders/{id}/receipt")
def download_receipt(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    receipt = core.generate_receipt(store, id)
    if not receipt:
        raise HTTPException(status_code=404, detail="Procurement order not found")
    # Return a simple text response as PDF generation is complex
    return Response(
        content=receipt,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=receipt-{id}.pdf"}
    )