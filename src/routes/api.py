from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    CreateUserRequest, UpdateUserRequest, UserResponse,
    CreateCategoryRequest, UpdateCategoryRequest, CategoryResponse,
    CreateGroupRequest, UpdateGroupRequest, GroupResponse, AddGroupMemberRequest, GroupMemberResponse,
    CreateExpenseRequest, UpdateExpenseRequest, ExpenseResponse, ExpenseListResponse,
    CreateSettlementRequest, SettlementResponse
)
from src.services import core

router = APIRouter()

# User endpoints
@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Expense endpoints
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    category_id: Optional[str] = Query(default=None),
    group_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    min_amount: Optional[Decimal] = Query(default=None),
    max_amount: Optional[Decimal] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, category_id=category_id, group_id=group_id,
        date_from=date_from, date_to=date_to, min_amount=min_amount, max_amount=max_amount,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(body: CreateExpenseRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_expense(store, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    expense = core.get_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=ExpenseResponse)
def update_expense(id: str, body: UpdateExpenseRequest, store: dict[str, Any] = Depends(get_store)):
    expense = core.update_expense(store, id, body)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.delete("/expenses/{id}", status_code=204)
def delete_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_expense(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Expense not found")
    return Response(status_code=204)

# Category endpoints
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CreateCategoryRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: UpdateCategoryRequest, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_category(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")
    return Response(status_code=204)

# Group endpoints
@router.get("/groups", response_model=List[GroupResponse])
def get_groups(store: dict[str, Any] = Depends(get_store)):
    return core.get_groups(store)

@router.post("/groups", response_model=GroupResponse, status_code=201)
def create_group(body: CreateGroupRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_group(store, body)

@router.get("/groups/{id}", response_model=GroupResponse)
def get_group(id: str, store: dict[str, Any] = Depends(get_store)):
    group = core.get_group(store, id)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group

@router.put("/groups/{id}", response_model=GroupResponse)
def update_group(id: str, body: UpdateGroupRequest, store: dict[str, Any] = Depends(get_store)):
    group = core.update_group(store, id, body)
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group

@router.post("/groups/{id}/members", response_model=GroupMemberResponse, status_code=201)
def add_group_member(id: str, body: AddGroupMemberRequest, store: dict[str, Any] = Depends(get_store)):
    member = core.add_group_member(store, id, body)
    if not member:
        raise HTTPException(status_code=404, detail="Group or user not found")
    return member

# Settlement endpoints
@router.get("/settlements", response_model=List[SettlementResponse])
def get_settlements(
    group_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_settlements(store, group_id=group_id, status=status)

@router.post("/settlements", response_model=SettlementResponse, status_code=201)
def create_settlement(body: CreateSettlementRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_settlement(store, body)

@router.post("/settlements/{id}/approve", response_model=SettlementResponse)
def approve_settlement(id: str, store: dict[str, Any] = Depends(get_store)):
    settlement = core.approve_settlement(store, id)
    if not settlement:
        raise HTTPException(status_code=404, detail="Settlement not found")
    return settlement