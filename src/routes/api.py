from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date
from src.database import get_store
from src.schemas import CalculationRequest, CalculationResponse, PreferencesRequest, PreferencesResponse
from src.services import core

router = APIRouter()

@router.get("/calculations")
def get_calculations(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    operation: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    """Get calculation history with filtering and pagination."""
    result = core.get_calculations(
        store=store,
        page=page,
        page_size=page_size,
        operation=operation,
        date_from=date_from,
        date_to=date_to
    )
    return result

@router.post("/calculations", response_model=CalculationResponse, status_code=201)
def create_calculation(
    body: CalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    """Store calculation result."""
    return core.create_calculation(store, body)

@router.get("/calculations/{id}", response_model=CalculationResponse)
def get_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get specific calculation."""
    calculation = core.get_calculation(store, id)
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return calculation

@router.delete("/calculations/{id}", status_code=204)
def delete_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete calculation from history."""
    success = core.delete_calculation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Calculation not found")

@router.delete("/calculations/clear", status_code=204)
def clear_calculations(store: dict[str, Any] = Depends(get_store)):
    """Clear all calculation history."""
    core.clear_calculations(store)

@router.get("/preferences", response_model=PreferencesResponse)
def get_preferences(store: dict[str, Any] = Depends(get_store)):
    """Get user preferences."""
    return core.get_preferences(store)

@router.put("/preferences", response_model=PreferencesResponse)
def update_preferences(
    body: PreferencesRequest,
    store: dict[str, Any] = Depends(get_store)
):
    """Update user preferences."""
    return core.update_preferences(store, body)