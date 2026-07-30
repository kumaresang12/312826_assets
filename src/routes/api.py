"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    CalculationCreate, CalculationResponse, CalculationListResponse,
    BasicCalculationRequest, ScientificCalculationRequest,
    LoanCalculationRequest, CompoundInterestRequest, RoiCalculationRequest,
    MemoryResponse, MemoryUpdateRequest,
    SettingsResponse, SettingsUpdate, ErrorResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Calculation Routes
@router.get("/calculations", response_model=CalculationListResponse)
def list_calculations(
    mode: Optional[str] = Query(default=None),
    calculation_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List calculation history."""
    return core.list_calculations(
        store,
        mode=mode,
        calculation_type=calculation_type,
        search=search,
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
    """Create a new calculation record."""
    return core.create_calculation(store, body)


@router.delete("/calculations", status_code=204)
def clear_all_calculations(store: dict[str, Any] = Depends(get_store)):
    """Clear all calculation history."""
    core.clear_all_calculations(store)
    return Response(status_code=204)


@router.get("/calculations/{calculation_id}", response_model=CalculationResponse)
def get_calculation(
    calculation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific calculation."""
    result = core.get_calculation(store, calculation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return result


@router.delete("/calculations/{calculation_id}", status_code=204)
def delete_calculation(
    calculation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a calculation from history."""
    deleted = core.delete_calculation(store, calculation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return Response(status_code=204)


@router.post("/calculations/basic", response_model=CalculationResponse, status_code=201)
def perform_basic_calculation(
    body: BasicCalculationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Perform a basic arithmetic calculation."""
    return core.perform_basic_calculation(store, body)


@router.post("/calculations/scientific", response_model=CalculationResponse, status_code=201)
def perform_scientific_calculation(
    body: ScientificCalculationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Perform a scientific calculation."""
    return core.perform_scientific_calculation(store, body)


@router.post("/calculations/financial/loan", response_model=CalculationResponse, status_code=201)
def calculate_loan_payment(
    body: LoanCalculationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Calculate loan/mortgage payment."""
    return core.calculate_loan_payment(store, body)


@router.post("/calculations/financial/compound-interest", response_model=CalculationResponse, status_code=201)
def calculate_compound_interest(
    body: CompoundInterestRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Calculate compound interest."""
    return core.calculate_compound_interest(store, body)


@router.post("/calculations/financial/roi", response_model=CalculationResponse, status_code=201)
def calculate_roi(
    body: RoiCalculationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Calculate return on investment."""
    return core.calculate_roi(store, body)


# Memory Routes
@router.get("/memory", response_model=MemoryResponse)
def get_memory(store: dict[str, Any] = Depends(get_store)):
    """Get current memory value."""
    return core.get_memory(store)


@router.post("/memory", response_model=MemoryResponse)
def update_memory(
    body: MemoryUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update memory value (M+, M-, MR, MC operations)."""
    return core.update_memory(store, body)


@router.delete("/memory", status_code=204)
def clear_memory(store: dict[str, Any] = Depends(get_store)):
    """Clear memory (MC)."""
    core.clear_memory(store)
    return Response(status_code=204)


# Settings Routes
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    """Get user calculator settings."""
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update calculator settings."""
    return core.update_settings(store, body)