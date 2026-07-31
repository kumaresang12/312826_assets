from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    StopCreate, StopUpdate, StopResponse, StopListResponse,
    RouteTemplateCreate, RouteTemplateUpdate, RouteTemplateResponse, RouteTemplateListResponse,
    CloneRouteTemplateRequest,
    VehicleCreate, VehicleUpdate, VehicleResponse, VehicleListResponse,
    DriverCreate, DriverUpdate, DriverResponse, DriverListResponse,
    RouteInstanceCreate, RouteInstanceUpdate, RouteInstanceResponse, RouteInstanceListResponse,
    AssignVehicleRequest, AssignDriverRequest, DispatchRequest,
    DashboardStats
)

router = APIRouter()


# Stop endpoints
@router.get("/stops", response_model=StopListResponse)
def list_stops(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_stops(store, search=search, stop_type=type, is_active=is_active, page=page, page_size=page_size)


@router.post("/stops", response_model=StopResponse, status_code=201)
def create_stop(body: StopCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_stop(store, body)


@router.get("/stops/{id}", response_model=StopResponse)
def get_stop(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_stop(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Stop not found")
    return result


@router.put("/stops/{id}", response_model=StopResponse)
def update_stop(id: str, body: StopUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_stop(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Stop not found")
    return result


@router.delete("/stops/{id}", status_code=204)
def delete_stop(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_stop(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Stop not found")
        raise HTTPException(status_code=422, detail=error)
    return Response(status_code=204)


# RouteTemplate endpoints
@router.get("/route-templates", response_model=RouteTemplateListResponse)
def list_route_templates(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    operating_day: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_route_templates(
        store, search=search, template_type=type, operating_day=operating_day,
        is_active=is_active, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/route-templates", response_model=RouteTemplateResponse, status_code=201)
def create_route_template(body: RouteTemplateCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_route_template(store, body)
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/route-templates/{id}", response_model=RouteTemplateResponse)
def get_route_template(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_route_template(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Route template not found")
    return result


@router.put("/route-templates/{id}", response_model=RouteTemplateResponse)
def update_route_template(id: str, body: RouteTemplateUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_route_template(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Route template not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/route-templates/{id}", status_code=204)
def delete_route_template(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_route_template(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Route template not found")
        raise HTTPException(status_code=422, detail=error)
    return Response(status_code=204)


@router.post("/route-templates/{id}/clone", response_model=RouteTemplateResponse, status_code=201)
def clone_route_template(id: str, body: CloneRouteTemplateRequest, store: dict[str, Any] = Depends(get_store)):
    result, error = core.clone_route_template(store, id, body.name)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Route template not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


# Vehicle endpoints
@router.get("/vehicles", response_model=VehicleListResponse)
def list_vehicles(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    min_capacity_weight: Optional[float] = Query(default=None),
    min_capacity_volume: Optional[float] = Query(default=None),
    available_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_vehicles(
        store, search=search, vehicle_type=type, status=status,
        min_capacity_weight=min_capacity_weight, min_capacity_volume=min_capacity_volume,
        available_date=available_date, page=page, page_size=page_size
    )


@router.post("/vehicles", response_model=VehicleResponse, status_code=201)
def create_vehicle(body: VehicleCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_vehicle(store, body)
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/vehicles/{id}", response_model=VehicleResponse)
def get_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_vehicle(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return result


@router.put("/vehicles/{id}", response_model=VehicleResponse)
def update_vehicle(id: str, body: VehicleUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_vehicle(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/vehicles/{id}", status_code=204)
def delete_vehicle(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_vehicle(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Vehicle not found")
        raise HTTPException(status_code=422, detail=error)
    return Response(status_code=204)


# Driver endpoints
@router.get("/drivers", response_model=DriverListResponse)
def list_drivers(
    search: Optional[str] = Query(default=None),
    license_class: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    certification: Optional[str] = Query(default=None),
    available_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_drivers(
        store, search=search, license_class=license_class, status=status,
        certification=certification, available_date=available_date, page=page, page_size=page_size
    )


@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(body: DriverCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_driver(store, body)
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/drivers/{id}", response_model=DriverResponse)
def get_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_driver(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Driver not found")
    return result


@router.put("/drivers/{id}", response_model=DriverResponse)
def update_driver(id: str, body: DriverUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_driver(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Driver not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/drivers/{id}", status_code=204)
def delete_driver(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_driver(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Driver not found")
        raise HTTPException(status_code=422, detail=error)
    return Response(status_code=204)


# RouteInstance endpoints
@router.get("/route-instances", response_model=RouteInstanceListResponse)
def list_route_instances(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    execution_date_from: Optional[str] = Query(default=None),
    execution_date_to: Optional[str] = Query(default=None),
    template_id: Optional[str] = Query(default=None),
    vehicle_id: Optional[str] = Query(default=None),
    driver_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="execution_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_route_instances(
        store, search=search, status=status, execution_date_from=execution_date_from,
        execution_date_to=execution_date_to, template_id=template_id, vehicle_id=vehicle_id,
        driver_id=driver_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/route-instances", response_model=RouteInstanceResponse, status_code=201)
def create_route_instance(body: RouteInstanceCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_route_instance(store, body)
    if error == "template_not_found":
        raise HTTPException(status_code=404, detail="Route template not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.get("/route-instances/{id}", response_model=RouteInstanceResponse)
def get_route_instance(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_route_instance(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Route instance not found")
    return result


@router.put("/route-instances/{id}", response_model=RouteInstanceResponse)
def update_route_instance(id: str, body: RouteInstanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_route_instance(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Route instance not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


@router.delete("/route-instances/{id}", status_code=204)
def delete_route_instance(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_route_instance(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Route instance not found")
        raise HTTPException(status_code=422, detail=error)
    return Response(status_code=204)


@router.post("/route-instances/{id}/assign-vehicle", response_model=RouteInstanceResponse)
def assign_vehicle_to_route(id: str, body: AssignVehicleRequest, store: dict[str, Any] = Depends(get_store)):
    result, error, status_code = core.assign_vehicle_to_route(store, id, body.vehicle_id)
    if error:
        raise HTTPException(status_code=status_code, detail=error)
    return result


@router.post("/route-instances/{id}/assign-driver", response_model=RouteInstanceResponse)
def assign_driver_to_route(id: str, body: AssignDriverRequest, store: dict[str, Any] = Depends(get_store)):
    result, error, status_code = core.assign_driver_to_route(store, id, body.driver_id)
    if error:
        raise HTTPException(status_code=status_code, detail=error)
    return result


@router.post("/route-instances/{id}/dispatch", response_model=RouteInstanceResponse)
def dispatch_route_instance(id: str, body: Optional[DispatchRequest] = None, store: dict[str, Any] = Depends(get_store)):
    dispatch_notes = body.dispatch_notes if body else None
    result, error = core.dispatch_route_instance(store, id, dispatch_notes)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Route instance not found")
    if error:
        raise HTTPException(status_code=422, detail=error)
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)