from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    UserRegisterRequest, UserResponse, LoginRequest, LoginResponse,
    TwoFactorSetupResponse, TwoFactorVerifyRequest,
    ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseResponse, ExpenseListResponse,
    ReceiptResponse, OcrResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    WorkspaceCreateRequest, WorkspaceResponse, WorkspaceListResponse,
    WorkspaceMemberCreateRequest, WorkspaceMemberResponse, WorkspaceMemberListResponse
)
from src.services import core
from datetime import date

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth routes
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegisterRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.post("/auth/2fa/setup", response_model=TwoFactorSetupResponse)
def setup_2fa(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, use first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=400, detail="No users found")
    return core.setup_2fa(store, users[0]["id"])

@router.post("/auth/2fa/verify")
def verify_2fa(body: TwoFactorVerifyRequest, store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, use first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=400, detail="No users found")
    return core.verify_2fa(store, users[0]["id"], body)

# Expense routes
@router.get("/expenses", response_model=ExpenseListResponse)
def get_expenses(
    category: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    min_amount: Optional[float] = None,
    max_amount: Optional[float] = None,
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_expenses(
        store, category=category, date_from=date_from, date_to=date_to,
        min_amount=min_amount, max_amount=max_amount,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/expenses", response_model=ExpenseResponse, status_code=201)
def create_expense(body: ExpenseCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_expense(store, body)

@router.get("/expenses/{id}", response_model=ExpenseResponse)
def get_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    expense = core.get_expense(store, id)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.put("/expenses/{id}", response_model=ExpenseResponse)
def update_expense(id: str, body: ExpenseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    expense = core.update_expense(store, id, body)
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense

@router.delete("/expenses/{id}", status_code=204)
def delete_expense(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_expense(store, id):
        raise HTTPException(status_code=404, detail="Expense not found")

# Receipt routes
@router.post("/receipts/upload", response_model=ReceiptResponse, status_code=201)
async def upload_receipt(
    file: UploadFile = File(...),
    expense_id: Optional[str] = Form(None),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_receipt(store, file, expense_id)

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

@router.post("/receipts/{id}/ocr", response_model=OcrResponse)
def process_receipt_ocr(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.process_receipt_ocr(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Receipt not found")
    return result

# Category routes
@router.get("/categories", response_model=CategoryListResponse)
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    category = core.update_category(store, id, body)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_category(store, id):
        raise HTTPException(status_code=404, detail="Category not found")

# Workspace routes
@router.get("/workspaces", response_model=WorkspaceListResponse)
def get_workspaces(store: dict[str, Any] = Depends(get_store)):
    return core.get_workspaces(store)

@router.post("/workspaces", response_model=WorkspaceResponse, status_code=201)
def create_workspace(body: WorkspaceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_workspace(store, body)

@router.get("/workspaces/{id}/members", response_model=WorkspaceMemberListResponse)
def get_workspace_members(id: str, store: dict[str, Any] = Depends(get_store)):
    members = core.get_workspace_members(store, id)
    if members is None:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return members

@router.post("/workspaces/{id}/members", response_model=WorkspaceMemberResponse, status_code=201)
def add_workspace_member(id: str, body: WorkspaceMemberCreateRequest, store: dict[str, Any] = Depends(get_store)):
    member = core.add_workspace_member(store, id, body)
    if not member:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return member