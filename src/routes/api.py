from typing import Any, Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    AgeCalculationRequest,
    AgeCalculationResponse,
    AnniversaryCalculationRequest,
    AnniversaryCalculationResponse,
    ElapsedTimeCalculationRequest,
    ElapsedTimeCalculationResponse,
    CalculationHistoryCreateRequest,
    CalculationHistoryResponse,
    CalculationHistoryListResponse,
    SavedDateCreateRequest,
    SavedDateUpdateRequest,
    SavedDateResponse,
    SavedDateListResponse,
    ShareLinkCreateRequest,
    ShareLinkResponse,
)
from src.services import core

router = APIRouter()


# Calculation endpoints
@router.post("/calculations/age", response_model=AgeCalculationResponse)
def calculate_age(
    body: AgeCalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.calculate_age(store, body)


@router.post("/calculations/anniversary", response_model=AnniversaryCalculationResponse)
def calculate_anniversary(
    body: AnniversaryCalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.calculate_anniversary(store, body)


@router.post("/calculations/elapsed", response_model=ElapsedTimeCalculationResponse)
def calculate_elapsed_time(
    body: ElapsedTimeCalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.calculate_elapsed_time(store, body)


# History endpoints
@router.get("/history", response_model=CalculationHistoryListResponse)
def list_calculation_history(
    calculation_type: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_calculation_history(
        store,
        calculation_type=calculation_type,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )


@router.post("/history", response_model=CalculationHistoryResponse, status_code=201)
def create_calculation_history(
    body: CalculationHistoryCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_calculation_history(store, body)


@router.delete("/history", status_code=204)
def clear_calculation_history(
    store: dict[str, Any] = Depends(get_store)
):
    core.clear_calculation_history(store)
    return Response(status_code=204)


@router.get("/history/{id}", response_model=CalculationHistoryResponse)
def get_calculation_history(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_calculation_history(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="History entry not found")
    return result


@router.delete("/history/{id}", status_code=204)
def delete_calculation_history(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_calculation_history(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History entry not found")
    return Response(status_code=204)


# Saved dates endpoints
@router.get("/saved-dates", response_model=SavedDateListResponse)
def list_saved_dates(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_saved_dates(
        store,
        category=category,
        search=search,
        page=page,
        page_size=page_size
    )


@router.post("/saved-dates", response_model=SavedDateResponse, status_code=201)
def create_saved_date(
    body: SavedDateCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_saved_date(store, body)


@router.get("/saved-dates/{id}", response_model=SavedDateResponse)
def get_saved_date(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_saved_date(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Saved date not found")
    return result


@router.put("/saved-dates/{id}", response_model=SavedDateResponse)
def update_saved_date(
    id: str,
    body: SavedDateUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_saved_date(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Saved date not found")
    return result


@router.delete("/saved-dates/{id}", status_code=204)
def delete_saved_date(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_saved_date(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Saved date not found")
    return Response(status_code=204)


# Share link endpoints
@router.post("/share", response_model=ShareLinkResponse, status_code=201)
def create_share_link(
    body: ShareLinkCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_share_link(store, body)


@router.get("/share/{code}", response_model=ShareLinkResponse)
def get_share_link(
    code: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_share_link(store, code)
    if not result:
        raise HTTPException(status_code=404, detail="Share link not found")
    return result