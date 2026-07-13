from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    Currency, ExchangeRate, ConversionRequest, ConversionResponse,
    TripCreateRequest, TripUpdateRequest, Trip,
    ExpenseCreateRequest, ExpenseUpdateRequest, Expense,
    BudgetCreateRequest, BudgetUpdateRequest, Budget
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/currencies", response_model=List[Currency])
def get_currencies(store: dict[str, Any] = Depends(get_store)):
    return core.get_currencies(store)

@router.get("/exchange-rates", response_model=ExchangeRate)
def get_exchange_rates(
    base: Optional[str] = None,
    target: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    if not base or not target:
        raise HTTPException(status_code=422, detail="Both base and target currency required")
    
    rate = core.get_exchange_rate(store, base, target)
    if not rate:
        raise HTTPException(status_code=404, detail="Exchange rate not found")
    
    return rate

@router.post("/convert", response_model=ConversionResponse)
def convert_currency(
    body: ConversionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.convert_currency(store, body)

@router.get("/trips")
def get_trips(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_trips(store, status, page, page_size)

@router.post("/trips", response_model=Trip, status_code=201)
def create_trip(
    body: TripCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_trip(store, body)

@router.get("/trips/{id}", response_model=Trip)
def get_trip(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    trip = core.get_trip(store, id)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip

@router.put("/trips/{id}", response_model=Trip)
def update_trip(
    id: str,
    body: TripUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    trip = core.update_trip(store, id, body)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip

@router.delete("/trips/{id}", status_code=204)
def delete_trip(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_trip(store, id):
        raise HTTPException(status_code=404, detail="Trip not found")
    return Response(status_code=204)

@router.get("/expenses")
def get_expenses(
    trip_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    currency: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(store, trip_id, category, currency, date_from, date_to, page, page_size)

@router.post("/expenses", response_model=Expense, status_code=201)
def create_expense(
    body: ExpenseCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.create_expense(store, body)
    if not expense:
        raise HTTPException(status_code=404, detail="Trip not found")
    return expense

@router.get("/expenses/{id}", response_model=Expense)
def get_expense(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.get_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=Expense)
def update_expense(
    id: str,
    body: ExpenseUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.update_expense(store, id, body)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.delete("/expenses/{id}", status_code=204)
def delete_expense(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_expense(store, id):
        raise HTTPException(status_code=404, detail="Expense not found")
    return Response(status_code=204)

@router.get("/budgets", response_model=List[Budget])
def get_budgets(
    trip_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_budgets(store, trip_id)

@router.post("/budgets", response_model=Budget, status_code=201)
def create_budget(
    body: BudgetCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    budget = core.create_budget(store, body)
    if not budget:
        raise HTTPException(status_code=404, detail="Trip not found or budget already exists for this category")
    return budget

@router.put("/budgets/{id}", response_model=Budget)
def update_budget(
    id: str,
    body: BudgetUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    budget = core.update_budget(store, id, body)
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget

@router.delete("/budgets/{id}", status_code=204)
def delete_budget(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_budget(store, id):
        raise HTTPException(status_code=404, detail="Budget not found")
    return Response(status_code=204)