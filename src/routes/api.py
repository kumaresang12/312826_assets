from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ShipmentRequest, ShipmentResponse, ShipmentsListResponse, ShipmentUpdate,
    CarrierRequest, CarrierResponse, CarrierUpdate,
    TrackingEventRequest, TrackingEventResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Shipment routes
@router.get("/shipments", response_model=ShipmentsListResponse)
def get_shipments(
    status: Optional[str] = Query(None),
    carrier_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_shipments(
        store,
        status=status,
        carrier_id=carrier_id,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/shipments", response_model=ShipmentResponse, status_code=201)
def create_shipment(
    body: ShipmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_shipment(store, body)

@router.get("/shipments/{id}", response_model=ShipmentResponse)
def get_shipment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    shipment = core.get_shipment(store, id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return shipment

@router.put("/shipments/{id}", response_model=ShipmentResponse)
def update_shipment(
    id: str,
    body: ShipmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    shipment = core.update_shipment(store, id, body)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return shipment

@router.delete("/shipments/{id}", status_code=204)
def delete_shipment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_shipment(store, id):
        raise HTTPException(status_code=404, detail="Shipment not found")

@router.get("/shipments/{id}/tracking", response_model=List[TrackingEventResponse])
def get_shipment_tracking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify shipment exists
    shipment = core.get_shipment(store, id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    
    return core.get_shipment_tracking(store, id)

# Carrier routes
@router.get("/carriers", response_model=List[CarrierResponse])
def get_carriers(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_carriers(
        store,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order
    )

@router.post("/carriers", response_model=CarrierResponse, status_code=201)
def create_carrier(
    body: CarrierRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_carrier(store, body)

@router.get("/carriers/{id}", response_model=CarrierResponse)
def get_carrier(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    carrier = core.get_carrier(store, id)
    if not carrier:
        raise HTTPException(status_code=404, detail="Carrier not found")
    return carrier

@router.put("/carriers/{id}", response_model=CarrierResponse)
def update_carrier(
    id: str,
    body: CarrierRequest,
    store: dict[str, Any] = Depends(get_store)
):
    carrier = core.update_carrier(store, id, body)
    if not carrier:
        raise HTTPException(status_code=404, detail="Carrier not found")
    return carrier

@router.delete("/carriers/{id}", status_code=204)
def delete_carrier(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_carrier(store, id):
        raise HTTPException(status_code=404, detail="Carrier not found")

# Tracking Event routes
@router.post("/tracking-events", response_model=TrackingEventResponse, status_code=201)
def create_tracking_event(
    body: TrackingEventRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_tracking_event(store, body)

# Dashboard route
@router.get("/reports/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query("30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)