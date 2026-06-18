from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    VerificationResponse, DecisionCreate,
    OfferCreate, OfferResponse, OfferListResponse,
    DisbursementCreate, DisbursementResponse, DisbursementListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_applications(
        store,
        status=status,
        search=search,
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


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "immutable":
        raise HTTPException(status_code=422, detail="Cannot update application in disbursed status")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "cannot_delete":
        raise HTTPException(status_code=422, detail="Cannot delete application with disbursements or in disbursed status")
    return None


@router.post("/applications/{application_id}/verify", response_model=VerificationResponse)
def verify_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/applications/{application_id}/decision", response_model=ApplicationResponse, status_code=201)
def submit_decision(
    application_id: str,
    body: DecisionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_decision(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/applications/{application_id}/offer", response_model=OfferResponse, status_code=201)
def generate_offer(
    application_id: str,
    body: OfferCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.generate_offer(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Offer endpoints
@router.get("/offers", response_model=OfferListResponse)
def list_offers(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_offers(store, status=status, page=page, page_size=page_size)


@router.get("/offers/{offer_id}", response_model=OfferResponse)
def get_offer(
    offer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_offer(store, offer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Offer not found")
    return result


@router.post("/offers/{offer_id}/accept", response_model=OfferResponse)
def accept_offer(
    offer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.accept_offer(store, offer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Offer not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Disbursement endpoints
@router.get("/disbursements", response_model=DisbursementListResponse)
def list_disbursements(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_disbursements(store, status=status, page=page, page_size=page_size)


@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def create_disbursement(
    body: DisbursementCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_disbursement(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Offer not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/disbursements/{disbursement_id}", response_model=DisbursementResponse)
def get_disbursement(
    disbursement_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_disbursement(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)