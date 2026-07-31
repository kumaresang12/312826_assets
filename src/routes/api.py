from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    VehicleCreate, VehicleUpdate, VehicleResponse, VehicleListResponse,
    DepotCreate, DepotUpdate, DepotResponse, DepotListResponse,
    ShipmentCreate, ShipmentUpdate, ShipmentResponse, ShipmentListResponse,
    RouteCreate, RouteUpdate, RouteResponse, RouteListResponse,
    OptimizationRequest, OptimizationJobResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Vehicle endpoints
@router.get("/vehicles", response_model=VehicleListResponse)
def list_vehicles(
    search: Optional[str] = Query(default=None),
    depot_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_vehicles(store, search, depot_id, status, sort_by, order, page, page_size)


@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(
    body: VehicleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_vehicle(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/vehicles/{vehicle_id}", response_model=VehicleResponse)
def get_vehicle(
    vehicle_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_vehicle(store, vehicle_id)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return result


@router.put("/vehicles/{vehicle_id}", response_model=VehicleResponse)
def update_vehicle(
    vehicle_id: str,
    body: VehicleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_vehicle(store, vehicle_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/vehicles/{vehicle_id}", status_code=204)
def delete_vehicle(
    vehicle_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_vehicle(store, vehicle_id)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Depot endpoints
@router.get("/depots", response_model=DepotListResponse)
def list_depots(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_depots(store, search, is_active, sort_by, order, page, page_size)


@router.post("/depots", response_model=DepotResponse, status_code=201)
def create_depot(
    body: DepotCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_depot(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/depots/{depot_id}", response_model=DepotResponse)
def get_depot(
    depot_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_depot(store, depot_id)
    if not result:
        raise HTTPException(status_code=404, detail="Depot not found")
    return result


@router.put("/depots/{depot_id}", response_model=DepotResponse)
def update_depot(
    depot_id: str,
    body: DepotUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_depot(store, depot_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Depot not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/depots/{depot_id}", status_code=204)
def delete_depot(
    depot_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_depot(store, depot_id)
    if not result:
        raise HTTPException(status_code=404, detail="Depot not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Shipment endpoints
@router.get("/shipments", response_model=ShipmentListResponse)
def list_shipments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    depot_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_shipments(store, search, status, priority, depot_id, sort_by, order, page, page_size)


@router.post("/shipments", response_model=ShipmentResponse, status_code=201)
def create_shipment(
    body: ShipmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_shipment(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/shipments/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(
    shipment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_shipment(store, shipment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Shipment not found")
    return result


@router.put("/shipments/{shipment_id}", response_model=ShipmentResponse)
def update_shipment(
    shipment_id: str,
    body: ShipmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_shipment(store, shipment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Shipment not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/shipments/{shipment_id}", status_code=204)
def delete_shipment(
    shipment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_shipment(store, shipment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Shipment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Route endpoints
@router.get("/routes", response_model=RouteListResponse)
def list_routes(
    status: Optional[str] = Query(default=None),
    vehicle_id: Optional[str] = Query(default=None),
    depot_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_routes(store, status, vehicle_id, depot_id, date_from, date_to, sort_by, order, page, page_size)


@router.post("/routes", response_model=RouteResponse, status_code=201)
def create_route(
    body: RouteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_route(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/routes/{route_id}", response_model=RouteResponse)
def get_route(
    route_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_route(store, route_id)
    if not result:
        raise HTTPException(status_code=404, detail="Route not found")
    return result


@router.put("/routes/{route_id}", response_model=RouteResponse)
def update_route(
    route_id: str,
    body: RouteUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_route(store, route_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Route not found")
    if "error" in result:
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/routes/{route_id}", status_code=204)
def delete_route(
    route_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_route(store, route_id)
    if not result:
        raise HTTPException(status_code=404, detail="Route not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/routes/{route_id}/approve", response_model=RouteResponse)
def approve_route(
    route_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_route(store, route_id)
    if not result:
        raise HTTPException(status_code=404, detail="Route not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Optimization endpoints
@router.post("/optimization/run", response_model=OptimizationJobResponse, status_code=201)
def run_optimization(
    body: OptimizationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.run_optimization(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/optimization/{job_id}", response_model=OptimizationJobResponse)
def get_optimization_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_optimization_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Optimization job not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)