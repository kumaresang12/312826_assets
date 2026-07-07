from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from src.database import get_store
from src.schemas import (
    AccountResponse, AccountUpdateRequest, AccountListResponse,
    TransactionResponse, TransactionListResponse,
    TransferCreateRequest, TransferUpdateRequest, TransferResponse, TransferListResponse,
    NotificationResponse, NotificationListResponse
)
from src.services import core

router = APIRouter()

# Account endpoints
@router.get("/accounts", response_model=AccountListResponse)
def get_accounts(
    account_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_accounts(store, account_type, status, page, page_size)

@router.get("/accounts/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    account = core.get_account(store, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

@router.put("/accounts/{account_id}", response_model=AccountResponse)
def update_account(
    account_id: str = Path(...),
    body: AccountUpdateRequest = ...,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.update_account(store, account_id, body)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

# Transaction endpoints
@router.get("/transactions", response_model=TransactionListResponse)
def get_transactions(
    account_id: Optional[str] = Query(None),
    transaction_type: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    amount_min: Optional[float] = Query(None),
    amount_max: Optional[float] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transactions(
        store, account_id, transaction_type, category, status,
        date_from, date_to, amount_min, amount_max, page, page_size
    )

@router.get("/transactions/{transaction_id}", response_model=TransactionResponse)
def get_transaction(
    transaction_id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    transaction = core.get_transaction(store, transaction_id)
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    return transaction

# Transfer endpoints
@router.get("/transfers", response_model=TransferListResponse)
def get_transfers(
    from_account_id: Optional[str] = Query(None),
    to_account_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transfers(store, from_account_id, to_account_id, status, page, page_size)

@router.post("/transfers", response_model=TransferResponse, status_code=201)
def create_transfer(
    body: TransferCreateRequest = ...,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate accounts exist
    from_account = core.get_account(store, body.from_account_id)
    if not from_account:
        raise HTTPException(status_code=404, detail="Source account not found")
    
    to_account = core.get_account(store, body.to_account_id)
    if not to_account:
        raise HTTPException(status_code=404, detail="Destination account not found")
    
    # Validate same account transfer
    if body.from_account_id == body.to_account_id:
        raise HTTPException(status_code=422, detail="Cannot transfer to same account")
    
    # Validate sufficient balance
    if from_account["balance"] < body.amount:
        raise HTTPException(status_code=422, detail="Insufficient funds")
    
    # Validate currency match
    if body.currency != from_account["currency"] or body.currency != to_account["currency"]:
        raise HTTPException(status_code=422, detail="Currency mismatch")
    
    return core.create_transfer(store, body)

@router.get("/transfers/{transfer_id}", response_model=TransferResponse)
def get_transfer(
    transfer_id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    transfer = core.get_transfer(store, transfer_id)
    if not transfer:
        raise HTTPException(status_code=404, detail="Transfer not found")
    return transfer

@router.put("/transfers/{transfer_id}", response_model=TransferResponse)
def update_transfer(
    transfer_id: str = Path(...),
    body: TransferUpdateRequest = ...,
    store: dict[str, Any] = Depends(get_store)
):
    transfer = core.update_transfer(store, transfer_id, body)
    if not transfer:
        raise HTTPException(status_code=404, detail="Transfer not found")
    return transfer

# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(None),
    priority: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, is_read, priority, page, page_size)

@router.put("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    notification = core.mark_notification_read(store, notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification