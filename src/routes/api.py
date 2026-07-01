from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    AccountResponse, AccountListResponse,
    TransactionResponse, TransactionListResponse,
    DashboardSummaryResponse,
    PreferencesUpdateRequest, PreferencesResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_user(store, user_id)
    if not result.get("success"):
        if result.get("reason") == "not_found":
            raise HTTPException(status_code=404, detail="User not found")
        raise HTTPException(status_code=400, detail=result.get("reason", "Cannot delete user"))
    return None


# Account endpoints
@router.get("/accounts", response_model=AccountListResponse)
def get_accounts(
    user_id: Optional[str] = Query(default=None),
    account_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_accounts(
        store,
        user_id=user_id,
        account_type=account_type,
        status=status,
        page=page,
        page_size=page_size
    )


@router.get("/accounts/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.get_account(store, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account


# Transaction endpoints
@router.get("/transactions", response_model=TransactionListResponse)
def get_transactions(
    account_id: Optional[str] = Query(default=None),
    transaction_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None),
    max_amount: Optional[float] = Query(default=None),
    sort_by: str = Query(default="transaction_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Validate date range
    if date_from and date_to and date_from > date_to:
        raise HTTPException(status_code=400, detail="date_from must be <= date_to")
    # Validate amount range
    if min_amount is not None and max_amount is not None and min_amount > max_amount:
        raise HTTPException(status_code=400, detail="min_amount must be <= max_amount")
    
    return core.get_transactions(
        store,
        account_id=account_id,
        transaction_type=transaction_type,
        status=status,
        date_from=date_from,
        date_to=date_to,
        min_amount=min_amount,
        max_amount=max_amount,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/transactions/{transaction_id}", response_model=TransactionResponse)
def get_transaction(
    transaction_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    transaction = core.get_transaction(store, transaction_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)


# Preferences endpoints
@router.get("/preferences", response_model=PreferencesResponse)
def get_preferences(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_preferences(store)


@router.put("/preferences", response_model=PreferencesResponse)
def update_preferences(
    body: PreferencesUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_preferences(store, body)