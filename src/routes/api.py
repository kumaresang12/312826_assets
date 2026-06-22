from typing import Any, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    RouteCreate, RouteUpdate, RouteResponse, RouteListResponse,
    StoreCreate, StoreUpdate, StoreResponse, StoreListResponse,
    VisitCreate, VisitUpdate, VisitResponse, VisitListResponse,
    CheckInRequest, CheckOutRequest,
    ActivityCreate, ActivityUpdate, ActivityResponse, ActivityListResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Route endpoints
@router.get("/routes", response_model=RouteListResponse)
def list_routes(
    status: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None, alias="date"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_routes(store, status=status, scheduled_date=date, page=page, page_size=page_size)


@router.post("/routes", response_model=RouteResponse, status_code=201)
def create_route(
    body: RouteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_route(store, body)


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
    return result


@router.delete("/routes/{route_id}", status_code=204)
def delete_route(
    route_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_route(store, route_id)
    if not success:
        raise HTTPException(status_code=404, detail="Route not found")
    return None


@router.post("/routes/{route_id}/optimize", response_model=RouteResponse)
def optimize_route(
    route_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.optimize_route(store, route_id)
    if not result:
        raise HTTPException(status_code=404, detail="Route not found")
    return result


# Store endpoints
@router.get("/stores", response_model=StoreListResponse)
def list_stores(
    search: Optional[str] = Query(default=None, max_length=100),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_stores(store, search=search, priority=priority, page=page, page_size=page_size)


@router.post("/stores", response_model=StoreResponse, status_code=201)
def create_store(
    body: StoreCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_store(store, body)


@router.get("/stores/{store_id}", response_model=StoreResponse)
def get_store_endpoint(
    store_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_store(store, store_id)
    if not result:
        raise HTTPException(status_code=404, detail="Store not found")
    return result


@router.put("/stores/{store_id}", response_model=StoreResponse)
def update_store(
    store_id: str,
    body: StoreUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_store(store, store_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Store not found")
    return result


@router.delete("/stores/{store_id}", status_code=204)
def delete_store(
    store_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success, error = core.delete_store(store, store_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Store not found")
    if error == "has_visits":
        raise HTTPException(status_code=422, detail="Cannot delete store with existing visits")
    return None


# Visit endpoints
@router.get("/visits", response_model=VisitListResponse)
def list_visits(
    route_id: Optional[str] = Query(default=None),
    store_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_visits(
        store, route_id=route_id, store_id=store_id, status=status,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )


@router.post("/visits", response_model=VisitResponse, status_code=201)
def create_visit(
    body: VisitCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_visit(store, body)
    if error == "route_not_found":
        raise HTTPException(status_code=404, detail="Route not found")
    if error == "store_not_found":
        raise HTTPException(status_code=404, detail="Store not found")
    if error == "sequence_exists":
        raise HTTPException(status_code=422, detail="Sequence number already exists for this route")
    return result


@router.get("/visits/{visit_id}", response_model=VisitResponse)
def get_visit(
    visit_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_visit(store, visit_id)
    if not result:
        raise HTTPException(status_code=404, detail="Visit not found")
    return result


@router.put("/visits/{visit_id}", response_model=VisitResponse)
def update_visit(
    visit_id: str,
    body: VisitUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.update_visit(store, visit_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Visit not found")
    if error == "sequence_exists":
        raise HTTPException(status_code=422, detail="Sequence number already exists for this route")
    return result


@router.delete("/visits/{visit_id}", status_code=204)
def delete_visit(
    visit_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_visit(store, visit_id)
    if not success:
        raise HTTPException(status_code=404, detail="Visit not found")
    return None


@router.post("/visits/{visit_id}/checkin", response_model=VisitResponse)
def checkin_visit(
    visit_id: str,
    body: CheckInRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.checkin_visit(store, visit_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Visit not found")
    if error == "invalid_status":
        raise HTTPException(status_code=422, detail="Visit must be in 'planned' status to check in")
    return result


@router.post("/visits/{visit_id}/checkout", response_model=VisitResponse)
def checkout_visit(
    visit_id: str,
    body: CheckOutRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.checkout_visit(store, visit_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Visit not found")
    if error == "invalid_status":
        raise HTTPException(status_code=422, detail="Visit must be in 'in_progress' status to check out")
    return result


# Activity endpoints
@router.get("/activities", response_model=ActivityListResponse)
def list_activities(
    visit_id: Optional[str] = Query(default=None),
    activity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_activities(store, visit_id=visit_id, activity_type=activity_type, page=page, page_size=page_size)


@router.post("/activities", response_model=ActivityResponse, status_code=201)
def create_activity(
    body: ActivityCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.create_activity(store, body)
    if error == "visit_not_found":
        raise HTTPException(status_code=404, detail="Visit not found")
    return result


@router.get("/activities/{activity_id}", response_model=ActivityResponse)
def get_activity(
    activity_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_activity(store, activity_id)
    if not result:
        raise HTTPException(status_code=404, detail="Activity not found")
    return result


@router.put("/activities/{activity_id}", response_model=ActivityResponse)
def update_activity(
    activity_id: str,
    body: ActivityUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_activity(store, activity_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Activity not found")
    return result


@router.delete("/activities/{activity_id}", status_code=204)
def delete_activity(
    activity_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_activity(store, activity_id)
    if not success:
        raise HTTPException(status_code=404, detail="Activity not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)