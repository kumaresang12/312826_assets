from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse, CategoryAnalyticsResponse,
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse, ExpenseListResponse,
    ApprovalRequest, RejectionRequest, PresignedUrlRequest, PresignedUrlResponse
)
from src.services import core

router = APIRouter()


def get_current_user_from_token(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    user = core.get_user_from_token(store, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if result.get("error") == "locked":
        raise HTTPException(status_code=423, detail="Account is locked. Try again later.")
    if result.get("error") == "invalid":
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return result


@router.post("/auth/logout", status_code=204)
def logout(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    core.logout(store, token)
    return None


@router.get("/auth/me", response_model=UserResponse)
def get_current_user(
    current_user: dict = Depends(get_current_user_from_token),
    store: dict[str, Any] = Depends(get_store)
):
    return core.format_user_response(store, current_user)


@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, is_active=is_active, search=search, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result.get("error") == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    if result.get("error") == "manager_not_found":
        raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.format_user_response(store, user)


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if result.get("error") == "manager_not_found":
        raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.get("/categories", response_model=CategoryListResponse)
def get_categories(
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_categories(store, is_active=is_active, search=search, page=page, page_size=page_size)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if result.get("error") == "name_exists":
        raise HTTPException(status_code=400, detail="Category name already exists")
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    category = core.get_category(store, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, category_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    if result.get("error") == "name_exists":
        raise HTTPException(status_code=422, detail="Category name already exists")
    return result


@router.get("/categories/{category_id}/analytics", response_model=CategoryAnalyticsResponse)
def get_category_analytics(category_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_category_analytics(store, category_id)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    status: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    submitter_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, status=status, category_id=category_id, date_from=date_from, date_to=date_to,
        submitter_id=submitter_id, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(
    body: ExpenseCreateRequest,
    current_user: dict = Depends(get_current_user_from_token),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_expense(store, body, current_user["id"])
    if result.get("error") == "category_not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    if result.get("error") == "category_inactive":
        raise HTTPException(status_code=422, detail="Category is inactive")
    if result.get("error") == "future_date":
        raise HTTPException(status_code=422, detail="Expense date cannot be in the future")
    return result


@router.get("/expenses/export")
def export_expenses(
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_expenses(store, status=status, date_from=date_from, date_to=date_to)
    return StreamingResponse(
        iter([csv_content]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses.csv"}
    )


@router.get("/expenses/{expense_id}", response_model=ExpenseResponse)
def get_expense(expense_id: str, store: dict[str, Any] = Depends(get_store)):
    expense = core.get_expense(store, expense_id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense


@router.put("/expenses/{expense_id}", response_model=ExpenseResponse)
def update_expense(expense_id: str, body: ExpenseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_expense(store, expense_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update expenses in Draft status")
    if result.get("error") == "category_not_found":
        raise HTTPException(status_code=404, detail="Category not found")
    if result.get("error") == "category_inactive":
        raise HTTPException(status_code=422, detail="Category is inactive")
    return result


@router.delete("/expenses/{expense_id}", status_code=204)
def delete_expense(expense_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_expense(store, expense_id)
    if result.get("error") == "not_found":
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete expenses in Draft status")
    return None


@router.post("/expenses/{expense_id}/submit", response_model=ExpenseResponse)
def submit_expense(expense_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_expense(store, expense_id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_draft":
        raise HTTPException(status_code=422, detail="Can only submit expenses in Draft status")
    return result


@router.post("/expenses/{expense_id}/approve", response_model=ExpenseResponse)
def approve_expense(
    expense_id: str,
    body: Optional[ApprovalRequest] = None,
    current_user: dict = Depends(get_current_user_from_token),
    store: dict[str, Any] = Depends(get_store)
):
    comment = body.comment if body else None
    result = core.approve_expense(store, expense_id, current_user["id"], comment)
    if not result:
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_pending":
        raise HTTPException(status_code=422, detail="Can only approve expenses in Pending Approval status")
    return result


@router.post("/expenses/{expense_id}/reject", response_model=ExpenseResponse)
def reject_expense(
    expense_id: str,
    body: RejectionRequest,
    current_user: dict = Depends(get_current_user_from_token),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_expense(store, expense_id, current_user["id"], body.rejection_reason)
    if not result:
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_pending":
        raise HTTPException(status_code=422, detail="Can only reject expenses in Pending Approval status")
    return result


@router.post("/expenses/{expense_id}/mark-paid", response_model=ExpenseResponse)
def mark_expense_paid(expense_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_expense_paid(store, expense_id)
    if not result:
        raise HTTPException(status_code=404, detail="Expense not found")
    if result.get("error") == "not_approved":
        raise HTTPException(status_code=422, detail="Can only mark approved expenses as paid")
    return result


@router.post("/uploads/presigned-url", response_model=PresignedUrlResponse)
def get_presigned_upload_url(body: PresignedUrlRequest, store: dict[str, Any] = Depends(get_store)):
    return core.get_presigned_upload_url(body.filename, body.content_type)