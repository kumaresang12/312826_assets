from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse, ExpenseListResponse,
    ApprovalResponse, ApprovalListResponse, ApprovalActionRequest, ApprovalRejectRequest,
    ProjectResponse, DashboardResponse, ReportResponse, ErrorResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    amount_min: Optional[float] = Query(default=None, ge=0),
    amount_max: Optional[float] = Query(default=None, ge=0),
    search: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="expense_date"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, status=status, category=category, project_id=project_id,
        date_from=date_from, date_to=date_to, amount_min=amount_min, amount_max=amount_max,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(
    body: ExpenseCreateRequest,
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
    success = core.delete_expense(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Expense not found")

@router.post("/expenses/{id}/submit", response_model=ExpenseResponse)
def submit_expense(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    expense = core.submit_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.get("/approvals/pending", response_model=ApprovalListResponse)
def get_pending_approvals(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pending_approvals(store, page=page, page_size=page_size)

@router.put("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_expense(
    id: str,
    body: ApprovalActionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.approve_expense(store, id, body.comment)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.put("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_expense(
    id: str,
    body: ApprovalRejectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.reject_expense(store, id, body.reason)
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval

@router.get("/projects", response_model=List[ProjectResponse])
def get_projects(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store)

@router.get("/reports/dashboard", response_model=DashboardResponse)
def get_dashboard_data(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_data(store)

@router.get("/reports/personal", response_model=ReportResponse)
def get_personal_report(
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    category: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_personal_report(store, start_date=start_date, end_date=end_date, category=category)