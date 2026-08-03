"""API route handlers."""
from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    CalculationCreate,
    CalculationResponse,
    CalculationListResponse,
    CalculationStatistics,
    MemoryUpdate,
    MemoryResponse,
    ErrorResponse,
)
from src.services import core

router = APIRouter()


@router.get("/calculations", response_model=CalculationListResponse)
def list_calculations(
    operation: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List calculation history with optional filtering."""
    return core.list_calculations(
        store,
        operation=operation,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/calculations", response_model=CalculationResponse, status_code=201)
def create_calculation(
    body: CalculationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Perform a calculation and save to history."""
    return core.create_calculation(store, body)


@router.delete("/calculations", status_code=204)
def clear_calculations(
    store: dict[str, Any] = Depends(get_store),
):
    """Clear all calculation history."""
    core.clear_calculations(store)
    return None


@router.get("/calculations/statistics", response_model=CalculationStatistics)
def get_calculation_statistics(
    store: dict[str, Any] = Depends(get_store),
):
    """Get calculation statistics."""
    return core.get_calculation_statistics(store)


@router.get("/calculations/{id}", response_model=CalculationResponse)
def get_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific calculation by ID."""
    result = core.get_calculation(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return result


@router.delete("/calculations/{id}", status_code=204)
def delete_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a specific calculation."""
    success = core.delete_calculation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return None


@router.get("/memory", response_model=MemoryResponse)
def get_memory(
    store: dict[str, Any] = Depends(get_store),
):
    """Get current memory value."""
    return core.get_memory(store)


@router.put("/memory", response_model=MemoryResponse)
def update_memory(
    body: MemoryUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update memory value."""
    return core.update_memory(store, body)


@router.delete("/memory", status_code=204)
def clear_memory(
    store: dict[str, Any] = Depends(get_store),
):
    """Clear memory (reset to zero)."""
    core.clear_memory(store)
    return None