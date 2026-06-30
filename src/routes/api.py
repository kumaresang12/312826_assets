from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    AccountCreate, AccountUpdate, AccountResponse, AccountListResponse,
    BeneficiaryCreate, BeneficiaryUpdate, BeneficiaryResponse, BeneficiaryListResponse,
    TransferCreate, TransferResponse, TransferListResponse,
    TransactionListResponse, PortfolioSummary
)
from src.services import core

router = APIRouter()


# Account Endpoints
@router.get("/accounts", response_model=AccountListResponse)
def list_accounts(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    account_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_accounts(
        store,
        search=search,
        status=status,
        account_type=account_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/accounts", response_model=AccountResponse, status_code=201)
def create_account(
    body: AccountCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_account(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/accounts/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    account = core.get_account(store, account_id)
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account


@router.put("/accounts/{account_id}", response_model=AccountResponse)
def update_account(
    account_id: str,
    body: AccountUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_account(store, account_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Account not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/accounts/{account_id}", status_code=204)
def delete_account(
    account_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_account(store, account_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Account not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.get("/accounts/{account_id}/transactions", response_model=TransactionListResponse)
def list_account_transactions(
    account_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_account_transactions(
        store,
        account_id=account_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return result


# Beneficiary Endpoints
@router.get("/beneficiaries", response_model=BeneficiaryListResponse)
def list_beneficiaries(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_beneficiaries(
        store,
        search=search,
        status=status,
        page=page,
        page_size=page_size
    )


@router.post("/beneficiaries", response_model=BeneficiaryResponse, status_code=201)
def create_beneficiary(
    body: BeneficiaryCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_beneficiary(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def get_beneficiary(
    beneficiary_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    beneficiary = core.get_beneficiary(store, beneficiary_id)
    if not beneficiary:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return beneficiary


@router.put("/beneficiaries/{beneficiary_id}", response_model=BeneficiaryResponse)
def update_beneficiary(
    beneficiary_id: str,
    body: BeneficiaryUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_beneficiary(store, beneficiary_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    return result


@router.delete("/beneficiaries/{beneficiary_id}", status_code=204)
def delete_beneficiary(
    beneficiary_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_beneficiary(store, beneficiary_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Transfer Endpoints
@router.get("/transfers", response_model=TransferListResponse)
def list_transfers(
    source_account_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_transfers(
        store,
        source_account_id=source_account_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/transfers", response_model=TransferResponse, status_code=201)
def create_transfer(
    body: TransferCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_transfer(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        elif result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/transfers/{transfer_id}", response_model=TransferResponse)
def get_transfer(
    transfer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    transfer = core.get_transfer(store, transfer_id)
    if not transfer:
        raise HTTPException(status_code=404, detail="Transfer not found")
    return transfer


@router.post("/transfers/{transfer_id}/cancel", response_model=TransferResponse)
def cancel_transfer(
    transfer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_transfer(store, transfer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Transfer not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Portfolio Endpoints
@router.get("/portfolio/summary", response_model=PortfolioSummary)
def get_portfolio_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_portfolio_summary(store)