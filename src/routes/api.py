from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    VehicleRequest, VehicleUpdate, VehicleResponse, VehicleListResponse,
    DriverRequest, DriverUpdate, DriverResponse, DriverListResponse,
    DeliveryRequest, DeliveryUpdate, DeliveryResponse, DeliveryListResponse,
    TrackingListResponse
)
from src.services import core

router = APIRouter()

# Vehicle endpoints
@router.get("/vehicles", response_model=VehicleListResponse)
def get_vehicles(
    search: Optional[str] = Query(None),
    vehicle_type: List[str] = Query([]),
    status: List[str] = Query([]),
    depot_id: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_vehicles(
        store, search=search, vehicle_type=vehicle_type or None,
        status=status or None, depot_id=depot_id, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )

@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(body: VehicleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_vehicle(store, body)

@router.get("/vehicles/{id}", response_model=VehicleResponse)
def get_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    vehicle = core.get_vehicle(store, id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(id: str, body: VehicleRequest, store: dict[str, Any] = Depends(get_store)):
    vehicle = core.update_vehicle(store, id, VehicleUpdate(**body.model_dump()))
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.delete("/vehicles/{id}", status_code=204)
def delete_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_vehicle(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Vehicle not found")

# Driver endpoints
@router.get("/drivers", response_model=DriverListResponse)
def get_drivers(
    search: Optional[str] = Query(None),
    status: List[str] = Query([]),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_drivers(
        store, search=search, status=status or None, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )

@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(body: DriverRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_driver(store, body)

@router.get("/drivers/{id}", response_model=DriverResponse)
def get_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    driver = core.get_driver(store, id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(id: str, body: DriverRequest, store: dict[str, Any] = Depends(get_store)):
    driver = core.update_driver(store, id, DriverUpdate(**body.model_dump()))
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.delete("/drivers/{id}", status_code=204)
def delete_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_driver(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Driver not found")

# Delivery endpoints
@router.get("/deliveries", response_model=DeliveryListResponse)
def get_deliveries(
    search: Optional[str] = Query(None),
    status: List[str] = Query([]),
    driver_id: Optional[str] = Query(None),
    vehicle_id: Optional[str] = Query(None),
    delivery_date: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deliveries(
        store, search=search, status=status or None, driver_id=driver_id,
        vehicle_id=vehicle_id, delivery_date=delivery_date, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )

@router.post("/deliveries", response_model=DeliveryResponse, status_code=201)
def create_delivery(body: DeliveryRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_delivery(store, body)

@router.get("/deliveries/{id}", response_model=DeliveryResponse)
def get_delivery(id: str, store: dict[str, Any] = Depends(get_store)):
    delivery = core.get_delivery(store, id)
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return delivery

@router.put("/deliveries/{id}", response_model=DeliveryResponse)
def update_delivery(id: str, body: DeliveryRequest, store: dict[str, Any] = Depends(get_store)):
    delivery = core.update_delivery(store, id, DeliveryUpdate(**body.model_dump()))
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return delivery

@router.delete("/deliveries/{id}", status_code=204)
def delete_delivery(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_delivery(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Delivery not found")

# Tracking endpoint
@router.get("/tracking", response_model=TrackingListResponse)
def get_tracking_data(
    vehicle_id: Optional[str] = Query(None),
    driver_id: Optional[str] = Query(None),
    delivery_id: Optional[str] = Query(None),
    from_time: Optional[str] = Query(None),
    to_time: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tracking_data(
        store, vehicle_id=vehicle_id, driver_id=driver_id,
        delivery_id=delivery_id, from_time=from_time, to_time=to_time
    )