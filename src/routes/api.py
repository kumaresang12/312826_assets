from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import *
from src.services import core
from datetime import date
import io
import csv

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=AuthResponse, status_code=201)
def register_user(body: UserRegister, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: UserLogin, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    return core.refresh_access_token(store, body.refresh_token)

# Expense endpoints
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    search: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    tag: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    amount_min: Optional[float] = Query(default=None, ge=0),
    amount_max: Optional[float] = Query(default=None, ge=0),
    sort_by: str = Query(default="date", pattern="^(date|amount|description)$"),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_expenses(
        store, user_id, search, category_id, tag, date_from, date_to,
        amount_min, amount_max, sort_by, order, page, page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(body: ExpenseCreate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.create_expense(store, user_id, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    expense = core.get_expense(store, user_id, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=ExpenseResponse)
def update_expense(id: str, body: ExpenseUpdate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    expense = core.update_expense(store, user_id, id, body)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.delete("/expenses/{id}", status_code=204)
def delete_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    if not core.delete_expense(store, user_id, id):
        raise HTTPException(status_code=404, detail="Expense not found")

# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_categories(store, user_id)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.create_category(store, user_id, body)

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    category = core.update_category(store, user_id, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    if not core.delete_category(store, user_id, id):
        raise HTTPException(status_code=404, detail="Category not found")

# Tag endpoints
@router.get("/tags", response_model=List[TagResponse])
def get_tags(
    search: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_tags(store, user_id, search)

# Budget endpoints
@router.get("/budgets", response_model=List[BudgetResponse])
def get_budgets(store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_budgets(store, user_id)

@router.post("/budgets", response_model=BudgetResponse, status_code=201)
def create_budget(body: BudgetCreate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.create_budget(store, user_id, body)

@router.get("/budgets/{id}", response_model=BudgetResponse)
def get_budget(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    budget = core.get_budget(store, user_id, id)
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget

@router.put("/budgets/{id}", response_model=BudgetResponse)
def update_budget(id: str, body: BudgetUpdate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    budget = core.update_budget(store, user_id, id, body)
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    return budget

@router.delete("/budgets/{id}", status_code=204)
def delete_budget(id: str, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    if not core.delete_budget(store, user_id, id):
        raise HTTPException(status_code=404, detail="Budget not found")

# Report endpoints
@router.get("/reports/summary", response_model=ExpenseSummaryResponse)
def get_expense_summary(
    period: str = Query(default="month", pattern="^(week|month|quarter|year)$"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_expense_summary(store, user_id, period, date_from, date_to)

@router.get("/reports/categories", response_model=CategoryBreakdownResponse)
def get_category_breakdown(
    period: str = Query(default="month", pattern="^(week|month|quarter|year)$"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    return core.get_category_breakdown(store, user_id, period, date_from, date_to)

@router.get("/reports/export")
def export_expenses(
    format: str = Query(..., pattern="^(csv|excel|pdf)$"),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    
    if format == "csv":
        data = core.export_expenses_csv(store, user_id, date_from, date_to, category_id)
        return StreamingResponse(
            io.StringIO(data),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=expenses.csv"}
        )
    else:
        # For excel/pdf, return a placeholder response
        return {"message": f"Export in {format} format not implemented in this demo"}

# User profile endpoints
@router.get("/users/profile", response_model=UserResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    user = core.get_user_profile(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/profile", response_model=UserResponse)
def update_user_profile(body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    # Mock user_id - in real app would come from JWT token
    user_id = "user1"
    user = core.update_user_profile(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user