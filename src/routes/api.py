from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    EligibilityResultResponse,
    ReviewItemUpdate, ReviewResolution, ReviewItemResponse, ReviewQueueListResponse,
    TransferCreditCreate, TransferCreditUpdate, TransferCreditResponse, TransferCreditListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    intake_channel: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_applications(
        store,
        search=search,
        status=status,
        intake_channel=intake_channel,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_application(store, body)


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_application(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return Response(status_code=204)


@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/applications/{id}/eligibility", response_model=EligibilityResultResponse)
def get_application_eligibility(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application_eligibility(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


# Review Queue endpoints
@router.get("/review-queue", response_model=ReviewQueueListResponse)
def list_review_queue(
    hold_reason: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sla_due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_review_queue(
        store,
        hold_reason=hold_reason,
        priority=priority,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/review-queue/{id}", response_model=ReviewItemResponse)
def get_review_item(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_review_item(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Review item not found")
    return result


@router.put("/review-queue/{id}", response_model=ReviewItemResponse)
def update_review_item(
    id: str,
    body: ReviewItemUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_review_item(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Review item not found")
    return result


@router.post("/review-queue/{id}/resolve", response_model=ReviewItemResponse)
def resolve_review_item(
    id: str,
    body: ReviewResolution,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resolve_review_item(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Review item not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Transfer Credit endpoints
@router.get("/transfer-credits", response_model=TransferCreditListResponse)
def list_transfer_credits(
    application_id: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_transfer_credits(
        store,
        application_id=application_id,
        validation_status=validation_status,
        page=page,
        page_size=page_size
    )


@router.post("/transfer-credits", response_model=TransferCreditResponse, status_code=201)
def create_transfer_credit(
    body: TransferCreditCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_transfer_credit(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/transfer-credits/{id}", response_model=TransferCreditResponse)
def get_transfer_credit(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_transfer_credit(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Transfer credit not found")
    return result


@router.put("/transfer-credits/{id}", response_model=TransferCreditResponse)
def update_transfer_credit(
    id: str,
    body: TransferCreditUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_transfer_credit(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Transfer credit not found")
    return result


@router.delete("/transfer-credits/{id}", status_code=204)
def delete_transfer_credit(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_transfer_credit(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Transfer credit not found")
    return Response(status_code=204)


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)