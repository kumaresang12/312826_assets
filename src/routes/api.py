from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List, Literal
from src.database import get_store
from src.schemas import (
    CalculationRequest,
    CalculationResponse,
    CalculationListResponse,
    PreferencesRequest,
    PreferencesResponse,
    StatsResponse,
    HealthResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}

@router.get("/calculations", response_model=CalculationListResponse)
def get_calculations(
    operation_type: Optional[Literal["addition", "subtraction", "multiplication", "division"]] = Query(None),
    has_error: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: Literal["created_at", "operand1", "operand2", "result"] = Query("created_at"),
    order: Literal["asc", "desc"] = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_calculations(
        store,
        operation_type=operation_type,
        has_error=has_error,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )

@router.post("/calculations", response_model=CalculationResponse, status_code=201)
def create_calculation(
    body: CalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_calculation(store, body)

@router.get("/calculations/{id}", response_model=CalculationResponse)
def get_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    calculation = core.get_calculation(store, id)
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return calculation

@router.delete("/calculations/{id}", status_code=204)
def delete_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_calculation(store, id):
        raise HTTPException(status_code=404, detail="Calculation not found")

@router.delete("/calculations/clear", status_code=204)
def clear_calculations(store: dict[str, Any] = Depends(get_store)):
    core.clear_calculations(store)

@router.get("/preferences", response_model=PreferencesResponse)
def get_preferences(store: dict[str, Any] = Depends(get_store)):
    return core.get_preferences(store)

@router.put("/preferences", response_model=PreferencesResponse)
def update_preferences(
    body: PreferencesRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_preferences(store, body)

@router.get("/stats", response_model=StatsResponse)
def get_calculation_stats(
    period: Literal["today", "week", "month", "year", "all"] = Query("all"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_calculation_stats(store, period)