from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.services import core
from src.schemas import (
    UserRequest, UserResponse, UserListResponse,
    ExpenseRequest, ExpenseResponse, ExpenseListResponse,
    ReceiptResponse, ApprovalRequest, RejectionRequest,
    DashboardStats
)
import io

router = APIRouter()

# Health endpoint (defined in main.py, not here to avoid double registration)

# Expense endpoints
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    status: List[str] = Query(default=[]),
    category: List[str] = Query(default=[]),
    start_date: str = Query(default=None),
    end_date: str = Query(default=None),
    employee_id: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store,
        status=status or None,
        category=category or None,
        start_date=start_date,
        end_date=end_date,
        employee_id=employee_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(
    body: ExpenseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_expense(store, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.get_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=ExpenseResponse)
def update_expense(
    id: str,
    body: ExpenseRequest,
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

@router.post("/expenses/{id}/submit", response_model=ExpenseResponse)
def submit_expense(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.submit_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.post("/expenses/{id}/approve", response_model=ExpenseResponse)
def approve_expense(
    id: str,
    body: ApprovalRequest = ApprovalRequest(),
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.approve_expense(store, id, body.comment)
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
    expense_id: str = Form(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_receipt(store, file, expense_id)

@router.delete("/receipts/{id}", status_code=204)
def delete_receipt(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_receipt(store, id):
        raise HTTPException(status_code=404, detail="Receipt not found")
    return Response(status_code=204)

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: List[str] = Query(default=[]),
    department: str = Query(default=None),
    active: bool = Query(default=None),
    search: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        role=role or None,
        department=department,
        active=active,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Dashboard/Reports endpoints
@router.get("/reports/dashboard", response_model=DashboardStats)
def get_dashboard_stats(
    start_date: str = Query(default=None),
    end_date: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, start_date, end_date)

@router.get("/reports/export")
def export_expenses(
    status: str = Query(default=None),
    start_date: str = Query(default=None),
    end_date: str = Query(default=None),
    employee_id: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_expenses(store, status, start_date, end_date, employee_id)
    
    def generate():
        yield csv_content
    
    return StreamingResponse(
        generate(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses.csv"}
    )