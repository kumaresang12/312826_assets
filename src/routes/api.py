from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date
from src.database import get_store
from src.schemas import (
    HealthResponse, CalculationCreate, CalculationResponse, CalculationListResponse,
    BatchDeleteRequest, ConstantCreate, ConstantUpdate, ConstantResponse,
    SettingsUpdate, SettingsResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

@router.get("/calculations", response_model=CalculationListResponse)
def get_calculations(
    search: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_calculations(store, search, start_date, end_date, page, page_size)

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
    if not core.delete_calculation(store, id):
        raise HTTPException(status_code=404, detail="Calculation not found")

@router.post("/calculations/batch-delete", status_code=204)
def batch_delete_calculations(
    body: BatchDeleteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    core.batch_delete_calculations(store, body.calculation_ids)

@router.get("/constants", response_model=List[ConstantResponse])
def get_constants(store: dict[str, Any] = Depends(get_store)):
    return core.get_constants(store)

@router.post("/constants", response_model=ConstantResponse, status_code=201)
def create_constant(
    body: ConstantCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_constant(store, body)

@router.put("/constants/{id}", response_model=ConstantResponse)
def update_constant(
    id: str,
    body: ConstantUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    constant = core.update_constant(store, id, body)
    if not constant:
        raise HTTPException(status_code=404, detail="Constant not found")
    return constant

@router.delete("/constants/{id}", status_code=204)
def delete_constant(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_constant(store, id):
        raise HTTPException(status_code=404, detail="Constant not found or cannot delete built-in constant")

@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)

@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_settings(store, body)