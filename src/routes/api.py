from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse,
    ExpenseListResponse, UserListResponse, UserResponse, ReceiptResponse,
    ExpenseSummaryResponse, ApprovalRequest, RejectionRequest
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Expense endpoints
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    employee_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, status=status, category=category, employee_id=employee_id,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(
    body: ExpenseCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_expense(store, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    expense = core.get_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=ExpenseResponse)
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
def delete_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_expense(store, id):
        raise HTTPException(status_code=404, detail="Expense not found")

@router.post("/expenses/{id}/submit", response_model=ExpenseResponse)
def submit_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    expense = core.submit_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.post("/expenses/{id}/approve", response_model=ExpenseResponse)
def approve_expense(
    id: str,
    body: Optional[ApprovalRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    comment = body.comment if body else None
    expense = core.approve_expense(store, id, comment)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.post("/expenses/{id}/reject", response_model=ExpenseResponse)
def reject_expense(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.reject_expense(store, id, body.reason, body.comment)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

# Receipt endpoints
@router.post("/receipts", response_model=ReceiptResponse, status_code=201)
async def upload_receipt(
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_receipt(store, file)

@router.get("/receipts/{id}", response_model=ReceiptResponse)
def get_receipt(id: str, store: dict[str, Any] = Depends(get_store)):
    receipt = core.get_receipt(store, id)
    if not receipt:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return receipt

@router.delete("/receipts/{id}", status_code=204)
def delete_receipt(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_receipt(store, id):
        raise HTTPException(status_code=404, detail="Receipt not found")

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, search=search, page=page, page_size=page_size)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Reports endpoint
@router.get("/reports/summary", response_model=ExpenseSummaryResponse)
def get_expense_summary(
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expense_summary(store, date_from=date_from, date_to=date_to, category=category, status=status)