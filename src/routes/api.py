from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, Optional, List, Literal
from src.database import get_store
from src.schemas import (
    CalculationResult, CreateCalculation, Calculation, CalculationsList,
    UpdateSettings, Settings, CalculationBase
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}

@router.post("/calculate", response_model=CalculationResult)
async def perform_calculation(
    body: CalculationBase,
    store: dict[str, Any] = Depends(get_store)
) -> CalculationResult:
    """Perform arithmetic calculation"""
    return core.perform_calculation(
        store, body.operand1, body.operator, body.operand2
    )

@router.get("/calculations", response_model=CalculationsList)
async def get_calculations(
    operator: Optional[Literal["+", "-", "*", "/"]] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: Literal["created_at", "result"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
) -> CalculationsList:
    """Get calculation history"""
    return core.get_calculations(
        store, operator=operator, page=page, page_size=page_size,
        sort_by=sort_by, order=order
    )

@router.post("/calculations", response_model=Calculation, status_code=201)
async def create_calculation(
    body: CreateCalculation,
    store: dict[str, Any] = Depends(get_store)
) -> Calculation:
    """Save calculation to history"""
    return core.create_calculation(store, body)

@router.get("/calculations/{id}", response_model=Calculation)
async def get_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
) -> Calculation:
    """Get single calculation"""
    calculation = core.get_calculation(store, id)
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    return calculation

@router.delete("/calculations/{id}", status_code=204)
async def delete_calculation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
) -> Response:
    """Delete calculation from history"""
    if not core.delete_calculation(store, id):
        raise HTTPException(status_code=404, detail="Calculation not found")
    return Response(status_code=204)

@router.get("/settings", response_model=Settings)
async def get_settings(
    store: dict[str, Any] = Depends(get_store)
) -> Settings:
    """Get calculator settings"""
    return core.get_settings(store)

@router.put("/settings", response_model=Settings)
async def update_settings(
    body: UpdateSettings,
    store: dict[str, Any] = Depends(get_store)
) -> Settings:
    """Update calculator settings"""
    return core.update_settings(store, body)