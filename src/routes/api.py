from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    UserRegistrationRequest, UserResponse, LoginRequest,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse, ExpenseListResponse,
    DashboardSummaryResponse
)
from src.services import core

router = APIRouter()

# Health endpoint (also defined in main.py but included here for completeness)
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=UserResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.post("/auth/logout", status_code=204)
def logout_user(store: dict[str, Any] = Depends(get_store)):
    return core.logout_user(store)

@router.get("/auth/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)

# Category endpoints
@router.get("/categories", response_model=CategoryListResponse)
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.patch("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_category(store, id, body)

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    core.delete_category(store, id)

# Expense endpoints
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    category_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, 
        category_id=category_id,
        date_from=date_from,
        date_to=date_to,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(body: ExpenseCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_expense(store, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    return core.get_expense(store, id)

@router.patch("/expenses/{id}", response_model=ExpenseResponse)
def update_expense(id: str, body: ExpenseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_expense(store, id, body)

@router.delete("/expenses/{id}", status_code=204)
def delete_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    core.delete_expense(store, id)

# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, date_from=date_from, date_to=date_to)