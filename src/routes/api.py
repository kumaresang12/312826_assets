from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List, Literal
from src.database import get_store
from src.schemas import (
    CalculationCreate, CalculationResponse, CalculationListResponse,
    FormulaCreate, FormulaUpdate, FormulaResponse, FormulaListResponse,
    StatsResponse
)
from src.services import core

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Calculation endpoints
@router.get("/calculations", response_model=CalculationListResponse)
def get_calculations(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    operation_type: Optional[Literal["add", "subtract", "multiply", "divide"]] = None,
    sort_by: Literal["created_at", "operation_type"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_calculations(
        store,
        operation_type=operation_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return CalculationListResponse(**result)

@router.post("/calculations", response_model=CalculationResponse, status_code=201)
def create_calculation(
    body: CalculationCreate,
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
    deleted = core.delete_calculation(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Calculation not found")

@router.get("/calculations/stats", response_model=StatsResponse)
def get_calculation_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_calculation_stats(store)

# Formula endpoints
@router.get("/formulas", response_model=FormulaListResponse)
def get_formulas(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_formulas(
        store,
        search=search,
        page=page,
        page_size=page_size
    )
    return FormulaListResponse(**result)

@router.post("/formulas", response_model=FormulaResponse, status_code=201)
def create_formula(
    body: FormulaCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_formula(store, body)

@router.get("/formulas/{id}", response_model=FormulaResponse)
def get_formula(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    formula = core.get_formula(store, id)
    if not formula:
        raise HTTPException(status_code=404, detail="Formula not found")
    return formula

@router.put("/formulas/{id}", response_model=FormulaResponse)
def update_formula(
    id: str,
    body: FormulaUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    formula = core.update_formula(store, id, body)
    if not formula:
        raise HTTPException(status_code=404, detail="Formula not found")
    return formula

@router.delete("/formulas/{id}", status_code=204)
def delete_formula(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_formula(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Formula not found")