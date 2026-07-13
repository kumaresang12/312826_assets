from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    VehicleRequest, VehicleUpdate, VehicleResponse,
    DriverRequest, DriverUpdate, DriverResponse,
    RouteRequest, RouteUpdate, RouteResponse,
    MaintenanceRequest, MaintenanceUpdate, MaintenanceResponse
)
from src.services import core

router = APIRouter()

# Vehicle routes
@router.get("/vehicles")
def get_vehicles(
    status: Optional[str] = Query(default=None),
    vehicle_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_vehicles(
        store,
        status=status,
        vehicle_type=vehicle_type,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["vehicles"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(
    body: VehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vehicle(store, body)

@router.get("/vehicles/{id}", response_model=VehicleResponse)
def get_vehicle(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    vehicle = core.get_vehicle(store, id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(
    id: str,
    body: VehicleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    vehicle = core.update_vehicle(store, id, body)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return vehicle

@router.delete("/vehicles/{id}", status_code=204)
def delete_vehicle(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_vehicle(store, id):
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return Response(status_code=204)

# Driver routes
@router.get("/drivers")
def get_drivers(
    status: Optional[str] = Query(default=None),
    license_class: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_drivers(
        store,
        status=status,
        license_class=license_class,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["drivers"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(
    body: DriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_driver(store, body)

@router.get("/drivers/{id}", response_model=DriverResponse)
def get_driver(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    driver = core.get_driver(store, id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(
    id: str,
    body: DriverRequest,
    store: dict[str, Any] = Depends(get_store)
):
    driver = core.update_driver(store, id, body)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver

@router.delete("/drivers/{id}", status_code=204)
def delete_driver(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_driver(store, id):
        raise HTTPException(status_code=404, detail="Driver not found")
    return Response(status_code=204)

# Route routes
@router.get("/routes")
def get_routes(
    status: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    vehicle_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_routes(
        store,
        status=status,
        driver_id=driver_id,
        vehicle_id=vehicle_id,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["routes"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/routes", response_model=RouteResponse, status_code=201)
def create_route(
    body: RouteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_route(store, body)

@router.get("/routes/{id}", response_model=RouteResponse)
def get_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.get_route(store, id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.put("/routes/{id}", response_model=RouteResponse)
def update_route(
    id: str,
    body: RouteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    route = core.update_route(store, id, body)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route

@router.delete("/routes/{id}", status_code=204)
def delete_route(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_route(store, id):
        raise HTTPException(status_code=404, detail="Route not found")
    return Response(status_code=204)

# Maintenance routes
@router.get("/maintenance")
def get_maintenance_records(
    status: Optional[str] = Query(default=None),
    vehicle_id: Optional[str] = Query(default=None),
    maintenance_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_maintenance_records(
        store,
        status=status,
        vehicle_id=vehicle_id,
        maintenance_type=maintenance_type,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["maintenance"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "pages": result["pagination"]["total_pages"]
    }

@router.post("/maintenance", response_model=MaintenanceResponse, status_code=201)
def create_maintenance_record(
    body: MaintenanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_maintenance_record(store, body)

@router.get("/maintenance/{id}", response_model=MaintenanceResponse)
def get_maintenance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    maintenance = core.get_maintenance_record(store, id)
    if not maintenance:
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return maintenance

@router.put("/maintenance/{id}", response_model=MaintenanceResponse)
def update_maintenance_record(
    id: str,
    body: MaintenanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    maintenance = core.update_maintenance_record(store, id, body)
    if not maintenance:
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return maintenance

@router.delete("/maintenance/{id}", status_code=204)
def delete_maintenance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_maintenance_record(store, id):
        raise HTTPException(status_code=404, detail="Maintenance record not found")
    return Response(status_code=204)