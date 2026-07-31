"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    CalculationCreate,
    CalculationResponse,
    CalculationListResponse,
    MemoryCreate,
    MemoryUpdate,
    MemoryResponse,
    MemoryListResponse,
)
from src.services import core

router = APIRouter()


# Calculation routes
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
    """List calculation history with optional filtering and pagination."""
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
    """Create a new calculation."""
    return core.create_calculation(store, body)


@router.delete("/calculations", status_code=204)
def clear_calculations(
    store: dict[str, Any] = Depends(get_store),
):
    """Clear all calculation history."""
    core.clear_calculations(store)
    return None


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
    """Delete a calculation from history."""
    success = core.delete_calculation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return None


# Memory routes
@router.get("/memories", response_model=MemoryListResponse)
def list_memories(
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store),
):
    """List all stored memory values."""
    return core.list_memories(store, sort_by=sort_by, order=order)


@router.post("/memories", response_model=MemoryResponse, status_code=201)
def create_memory(
    body: MemoryCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Store a value in memory."""
    return core.create_memory(store, body)


@router.delete("/memories", status_code=204)
def clear_memories(
    store: dict[str, Any] = Depends(get_store),
):
    """Clear all memory slots."""
    core.clear_memories(store)
    return None


@router.get("/memories/{id}", response_model=MemoryResponse)
def get_memory(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific memory value by ID."""
    result = core.get_memory(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Memory not found")
    return result


@router.put("/memories/{id}", response_model=MemoryResponse)
def update_memory(
    id: str,
    body: MemoryUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a memory value."""
    result = core.update_memory(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Memory not found")
    return result


@router.delete("/memories/{id}", status_code=204)
def delete_memory(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a memory value."""
    success = core.delete_memory(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Memory not found")
    return None