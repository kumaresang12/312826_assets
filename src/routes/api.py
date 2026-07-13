from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TransactionRequest, TransactionResponse, TransactionListResponse,
    CategoryRequest, CategoryResponse, CategoryListResponse,
    MonthlySummaryResponse, ChartDataResponse
)
from src.services import core

router = APIRouter()

# Transaction endpoints
@router.post("/transactions", response_model=TransactionResponse, status_code=201)
def create_transaction(body: TransactionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_transaction(store, body)

@router.get("/transactions", response_model=TransactionListResponse)
def get_transactions(
    month: Optional[str] = Query(None, description="Filter by month (YYYY-MM format)"),
    type: Optional[str] = Query(None, description="Filter by transaction type"),
    category: Optional[str] = Query(None, description="Filter by category"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transactions(store, month=month, type=type, category=category, page=page, page_size=page_size)

@router.get("/transactions/{id}", response_model=TransactionResponse)
def get_transaction(id: str, store: dict[str, Any] = Depends(get_store)):
    transaction = core.get_transaction(store, id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

# Category endpoints
@router.get("/categories", response_model=CategoryListResponse)
def get_categories(
    type: Optional[str] = Query(None, description="Filter categories by transaction type"),
    store: dict[str, Any] = Depends(get_store)
):
    categories = core.get_categories(store, type=type)
    return {"categories": categories}

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryRequest, store: dict[str, Any] = Depends(get_store)):
    updated = core.update_category(store, id, body)
    if not updated:
        raise HTTPException(status_code=404, detail="Category not found")
    return updated

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_category(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Category not found")

# Analytics endpoints
@router.get("/analytics/monthly-summary", response_model=MonthlySummaryResponse)
def get_monthly_summary(
    month: Optional[str] = Query(None, description="Month in YYYY-MM format"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_monthly_summary(store, month)

@router.get("/analytics/chart-data", response_model=ChartDataResponse)
def get_chart_data(
    months: int = Query(12, ge=1, le=24, description="Number of months to include"),
    store: dict[str, Any] = Depends(get_store)
):
    chart_data = core.get_chart_data(store, months)
    return {"months": chart_data}