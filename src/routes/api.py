from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    TravelRequestCreate, TravelRequestUpdate, TravelRequestResponse, TravelRequestList,
    ApprovalResponse, ApprovalList, ApprovalComments, RejectionComments,
    BookingResponse, BookingList, CancellationReason,
    DashboardStats
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Travel Requests
@router.get("/travel-requests", response_model=TravelRequestList)
def get_travel_requests(
    status: Optional[str] = Query(default=None),
    traveler_email: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    destination: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_travel_requests(
        store, status=status, traveler_email=traveler_email,
        department=department, destination=destination,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/travel-requests", response_model=TravelRequestResponse, status_code=201)
def create_travel_request(
    body: TravelRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_travel_request(store, body)

@router.get("/travel-requests/{id}", response_model=TravelRequestResponse)
def get_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_travel_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return request

@router.put("/travel-requests/{id}", response_model=TravelRequestResponse)
def update_travel_request(
    id: str,
    body: TravelRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_travel_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return request

@router.delete("/travel-requests/{id}", status_code=204)
def delete_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_travel_request(store, id):
        raise HTTPException(status_code=404, detail="Travel request not found")

@router.post("/travel-requests/{id}/submit", response_model=TravelRequestResponse)
def submit_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.submit_travel_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return request

# Approvals
@router.get("/approvals", response_model=ApprovalList)
def get_approvals(
    approver_email: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store, approver_email=approver_email, status=status, priority=priority,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.get_approval(store, id)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_request(
    id: str,
    body: ApprovalComments,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.approve_request(store, id, body.comments)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_request(
    id: str,
    body: RejectionComments,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.reject_request(store, id, body.comments)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

# Bookings
@router.get("/bookings", response_model=BookingList)
def get_bookings(
    travel_request_id: Optional[str] = Query(default=None),
    traveler_email: Optional[str] = Query(default=None),
    booking_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_bookings(
        store, travel_request_id=travel_request_id, traveler_email=traveler_email,
        booking_type=booking_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.get("/bookings/{id}", response_model=BookingResponse)
def get_booking(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.get_booking(store, id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

@router.post("/bookings/{id}/cancel", response_model=BookingResponse)
def cancel_booking(
    id: str,
    body: CancellationReason,
    store: dict[str, Any] = Depends(get_store)
):
    booking = core.cancel_booking(store, id, body.reason)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    period: str = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)