from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    Account, CreateAccountRequest, UpdateAccountRequest, AccountsResponse,
    Transaction, TransactionsResponse,
    Payment, CreatePaymentRequest, ConfirmPaymentRequest,
    UserProfile, UpdateProfileRequest, ChangePasswordRequest,
    AdminUser, UpdateAdminUserRequest, AdminUsersResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Account endpoints
@router.get("/accounts", response_model=AccountsResponse)
def get_accounts(
    account_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    result = core.get_accounts(store, user_id, account_type, status, page, page_size)
    return result

@router.post("/accounts", response_model=Account, status_code=201)
def create_account(
    body: CreateAccountRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    return core.create_account(store, user_id, body)

@router.get("/accounts/{id}", response_model=Account)
def get_account(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    account = core.get_account(store, id, user_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

@router.put("/accounts/{id}", response_model=Account)
def update_account(
    id: str,
    body: UpdateAccountRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    account = core.update_account(store, id, user_id, body)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

# Transaction endpoints
@router.get("/transactions", response_model=TransactionsResponse)
def get_transactions(
    account_id: Optional[str] = Query(default=None),
    transaction_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    result = core.get_transactions(
        store, user_id, account_id, transaction_type, status, 
        start_date, end_date, page, page_size
    )
    return result

@router.get("/transactions/{id}", response_model=Transaction)
def get_transaction(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    transaction = core.get_transaction(store, id, user_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

# Payment endpoints
@router.post("/payments", response_model=Payment, status_code=201)
def create_payment(
    body: CreatePaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    return core.create_payment(store, user_id, body)

@router.get("/payments/{id}", response_model=Payment)
def get_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    payment = core.get_payment(store, id, user_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

@router.post("/payments/{id}/confirm", response_model=Payment)
def confirm_payment(
    id: str,
    body: ConfirmPaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    payment = core.confirm_payment(store, id, user_id, body.otp)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

# Profile endpoints
@router.get("/profile", response_model=UserProfile)
def get_profile(
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    profile = core.get_profile(store, user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/profile", response_model=UserProfile)
def update_profile(
    body: UpdateProfileRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    profile = core.update_profile(store, user_id, body)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

# Security endpoints
@router.post("/security/change-password")
def change_password(
    body: ChangePasswordRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    success = core.change_password(store, user_id, body.current_password, body.new_password)
    if not success:
        raise HTTPException(status_code=422, detail="Invalid current password")
    return {"message": "Password changed successfully"}

# Admin endpoints
@router.get("/admin/users", response_model=AdminUsersResponse)
def get_admin_users(
    status: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_admin_users(store, status, role, search, page, page_size)
    return result

@router.put("/admin/users/{id}", response_model=AdminUser)
def update_admin_user(
    id: str,
    body: UpdateAdminUserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_admin_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    # Mock user_id for demonstration - in real app would come from auth
    user_id = "default-user"
    return core.get_dashboard_summary(store, user_id)