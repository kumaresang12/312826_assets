from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ExpenseCategoryCreate, ExpenseCategoryUpdate, ExpenseCategoryResponse, ExpenseCategoryListResponse,
    ExpenseClaimCreate, ExpenseClaimUpdate, ExpenseClaimResponse, ExpenseClaimDetailResponse, ExpenseClaimListResponse,
    ExpenseClaimLineCreate, ExpenseClaimLineUpdate, ExpenseClaimLineResponse, ExpenseClaimLineListResponse,
    ApprovalDecision, ApprovalResponse, ApprovalDetailResponse, ApprovalListResponse,
    EmployeeResponse, EmployeeListResponse,
    DashboardSummary, MyClaimsSummary
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Employee Endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, search=search, department=department, page=page, page_size=page_size)


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


# Expense Category Endpoints
@router.get("/expense-categories", response_model=ExpenseCategoryListResponse)
def list_expense_categories(
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expense_categories(store, is_active=is_active, page=page, page_size=page_size)


@router.post("/expense-categories", response_model=ExpenseCategoryResponse, status_code=201)
def create_expense_category(body: ExpenseCategoryCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_expense_category(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Category code already exists")
    return result


@router.get("/expense-categories/{id}", response_model=ExpenseCategoryResponse)
def get_expense_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_expense_category(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense category not found")
    return result


@router.put("/expense-categories/{id}", response_model=ExpenseCategoryResponse)
def update_expense_category(id: str, body: ExpenseCategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_expense_category(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Expense category not found")
    return result


@router.delete("/expense-categories/{id}", status_code=204)
def delete_expense_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_expense_category(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense category not found")
    return None


# Expense Claim Endpoints
@router.get("/expense-claims", response_model=ExpenseClaimListResponse)
def list_expense_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    employee_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expense_claims(
        store, search=search, status=status, employee_id=employee_id,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/expense-claims", response_model=ExpenseClaimResponse, status_code=201)
def create_expense_claim(body: ExpenseClaimCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_expense_claim(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.get("/expense-claims/{id}", response_model=ExpenseClaimDetailResponse)
def get_expense_claim(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_expense_claim_detail(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense claim not found")
    return result


@router.put("/expense-claims/{id}", response_model=ExpenseClaimResponse)
def update_expense_claim(id: str, body: ExpenseClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_expense_claim(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Expense claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be updated")
    return result


@router.delete("/expense-claims/{id}", status_code=204)
def delete_expense_claim(id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.delete_expense_claim(store, id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Expense claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be deleted")
    return None


@router.post("/expense-claims/{id}/submit", response_model=ExpenseClaimResponse)
def submit_expense_claim(id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.submit_expense_claim(store, id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Expense claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be submitted")
    if error == "no_lines":
        raise HTTPException(status_code=422, detail="Claim must have at least one line item")
    return result


# Expense Claim Line Endpoints
@router.get("/expense-claim-lines", response_model=ExpenseClaimLineListResponse)
def list_expense_claim_lines(
    expense_claim_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expense_claim_lines(store, expense_claim_id=expense_claim_id, page=page, page_size=page_size)


@router.post("/expense-claim-lines", response_model=ExpenseClaimLineResponse, status_code=201)
def create_expense_claim_line(body: ExpenseClaimLineCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_expense_claim_line(store, body)
    if error == "claim_not_found":
        raise HTTPException(status_code=404, detail="Expense claim not found")
    if error == "category_not_found":
        raise HTTPException(status_code=404, detail="Expense category not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only add lines to draft claims")
    return result


@router.get("/expense-claim-lines/{id}", response_model=ExpenseClaimLineResponse)
def get_expense_claim_line(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_expense_claim_line(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense claim line not found")
    return result


@router.put("/expense-claim-lines/{id}", response_model=ExpenseClaimLineResponse)
def update_expense_claim_line(id: str, body: ExpenseClaimLineUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_expense_claim_line(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Expense claim line not found")
    if error == "category_not_found":
        raise HTTPException(status_code=404, detail="Expense category not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update lines on draft claims")
    return result


@router.delete("/expense-claim-lines/{id}", status_code=204)
def delete_expense_claim_line(id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.delete_expense_claim_line(store, id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Expense claim line not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete lines from draft claims")
    return None


# Approval Endpoints
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    status: Optional[str] = Query(default=None),
    approver_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store, status=status, approver_id=approver_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/approvals/{id}", response_model=ApprovalDetailResponse)
def get_approval(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval_detail(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_claim(id: str, body: ApprovalDecision, store: dict[str, Any] = Depends(get_store)):
    result, error = core.approve_claim(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Approval not found")
    if error == "already_decided":
        raise HTTPException(status_code=422, detail="Approval already decided")
    return result


@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_claim(id: str, body: ApprovalDecision, store: dict[str, Any] = Depends(get_store)):
    result, error = core.reject_claim(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Approval not found")
    if error == "already_decided":
        raise HTTPException(status_code=422, detail="Approval already decided")
    return result


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/my-claims", response_model=MyClaimsSummary)
def get_my_claims_summary(
    employee_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_my_claims_summary(store, employee_id)