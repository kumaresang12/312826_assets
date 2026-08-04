from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth routes
@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body)

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)

# Request routes
@router.get("/requests", response_model=RequestList)
def get_requests(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: Optional[str] = Query(None),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_requests(
        store, status=status, priority=priority, category_id=category_id,
        assigned_to=assigned_to, search=search, page=page, page_size=page_size,
        sort_by=sort_by, order=order
    )

@router.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(body: CreateRequestRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_request(store, body)

@router.patch("/requests/bulk-update")
def bulk_update_requests(body: BulkUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_update_requests(store, body.request_ids, body.status, body.assigned_to)

@router.get("/requests/{id}", response_model=RequestResponse)
def get_request(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    return result

@router.put("/requests/{id}", response_model=RequestResponse)
def update_request(id: str, body: UpdateRequestRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    return result

@router.delete("/requests/{id}", status_code=204)
def delete_request(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_request(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Request not found")

# Comment routes
@router.get("/requests/{id}/comments", response_model=List[CommentResponse])
def get_request_comments(id: str, store: dict[str, Any] = Depends(get_store)):
    return core.get_request_comments(store, id)

@router.post("/requests/{id}/comments", response_model=CommentResponse, status_code=201)
def create_comment(id: str, body: CreateCommentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_comment(store, id, body)

# Attachment routes
@router.post("/requests/{id}/attachments", response_model=AttachmentResponse, status_code=201)
async def upload_attachment(id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    return await core.upload_attachment(store, id, file)

# Category routes
@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)

@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CreateCategoryRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_category(store, body)

@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: UpdateCategoryRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    return result

@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_category(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")

# User routes
@router.get("/users", response_model=List[UserResponse])
def get_users(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, search=search)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")

# Report routes
@router.get("/reports/requests", response_model=ReportData)
def get_request_reports(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    group_by: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_request_reports(store, start_date, end_date, group_by, category_id)

@router.get("/reports/export")
def export_reports(
    format: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.export_reports(store, format, start_date, end_date)

# SLA Policy routes
@router.get("/sla-policies", response_model=List[SLAPolicyResponse])
def get_sla_policies(store: dict[str, Any] = Depends(get_store)):
    return core.get_sla_policies(store)

@router.post("/sla-policies", response_model=SLAPolicyResponse, status_code=201)
def create_sla_policy(body: CreateSLAPolicyRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_sla_policy(store, body)

@router.put("/sla-policies/{id}", response_model=SLAPolicyResponse)
def update_sla_policy(id: str, body: UpdateSLAPolicyRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_sla_policy(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SLA Policy not found")
    return result

@router.delete("/sla-policies/{id}", status_code=204)
def delete_sla_policy(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_sla_policy(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="SLA Policy not found")