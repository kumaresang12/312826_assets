from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse,
    CreateUserRequest, UpdateUserRequest, UserResponse, UserListResponse,
    CreateRequestRequest, CancelRequestRequest, RequestResponse, RequestListResponse, RequestDetailResponse,
    AuditRequestListResponse, ApprovalDecisionRequest,
    CreateApprovalRuleRequest, UpdateApprovalRuleRequest, ApprovalRuleResponse, ApprovalRuleListResponse,
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.username, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    return None


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_users(store, search=search, role=role, active=active, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Request endpoints
@router.get("/requests", response_model=RequestListResponse)
def list_requests(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    urgency: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_requests(
        store, requester_id=None, status=status, category=category, urgency=urgency,
        date_from=date_from, date_to=date_to, search=search, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )


@router.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(body: CreateRequestRequest, store: dict[str, Any] = Depends(get_store)):
    users = list(store.get("users", {}).values())
    requester = next((u for u in users if "REQUESTER" in u.get("roles", [])), None)
    if not requester:
        raise HTTPException(status_code=400, detail="No requester user found")
    result = core.create_request(store, body, requester["id"])
    return result


@router.get("/requests/{id}", response_model=RequestDetailResponse)
def get_request(id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_request_detail(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


@router.put("/requests/{id}/cancel", response_model=RequestResponse)
def cancel_request(id: str, body: CancelRequestRequest, store: dict[str, Any] = Depends(get_store)):
    request = core.get_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    result = core.cancel_request(store, id, request["requester_id"], body.cancellation_reason)
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Request cannot be cancelled in current status")
    return result


# Approval endpoints
@router.get("/approvals/pending", response_model=RequestListResponse)
def list_pending_approvals(
    category: Optional[str] = Query(default=None),
    urgency: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_pending_approvals(
        store, approver_level="L1", category=category, urgency=urgency,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/approvals/{request_id}/approve", response_model=RequestResponse)
def approve_request(
    request_id: str,
    body: ApprovalDecisionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    request = core.get_request(store, request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    users = list(store.get("users", {}).values())
    approver = next((u for u in users if "APPROVER_L1" in u.get("roles", []) or "APPROVER_L2" in u.get("roles", [])), None)
    if not approver:
        raise HTTPException(status_code=400, detail="No approver user found")
    
    level = "L1" if request["status"] == "PENDING_L1" else "L2"
    result = core.approve_request(store, request_id, approver["id"], level, body.comments)
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Request is not in a valid status for approval")
    return result


@router.post("/approvals/{request_id}/reject", response_model=RequestResponse)
def reject_request(
    request_id: str,
    body: ApprovalDecisionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    request = core.get_request(store, request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    users = list(store.get("users", {}).values())
    approver = next((u for u in users if "APPROVER_L1" in u.get("roles", []) or "APPROVER_L2" in u.get("roles", [])), None)
    if not approver:
        raise HTTPException(status_code=400, detail="No approver user found")
    
    level = "L1" if request["status"] == "PENDING_L1" else "L2"
    result = core.reject_request(store, request_id, approver["id"], level, body.comments)
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Request is not in a valid status for rejection")
    return result


# Audit endpoints
@router.get("/audit/requests", response_model=AuditRequestListResponse)
def list_all_requests_audit(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    urgency: Optional[str] = Query(default=None),
    requester_id: Optional[str] = Query(default=None),
    approver_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_all_requests_audit(
        store, status=status, category=category, urgency=urgency,
        requester_id=requester_id, approver_id=approver_id,
        date_from=date_from, date_to=date_to, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/audit/requests/{id}", response_model=RequestDetailResponse)
def get_request_audit(id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_request_detail(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request


# Approval Rules endpoints
@router.get("/approval-rules", response_model=ApprovalRuleListResponse)
def list_approval_rules(
    category: Optional[str] = Query(default=None),
    active: Optional[bool] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_approval_rules(store, category=category, active=active)


@router.post("/approval-rules", response_model=ApprovalRuleResponse, status_code=201)
def create_approval_rule(body: CreateApprovalRuleRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_approval_rule(store, body)
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Duplicate active rule for same category/threshold")
    return result


@router.get("/approval-rules/{id}", response_model=ApprovalRuleResponse)
def get_approval_rule(id: str, store: dict[str, Any] = Depends(get_store)):
    rule = core.get_approval_rule(store, id)
    if not rule:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return rule


@router.put("/approval-rules/{id}", response_model=ApprovalRuleResponse)
def update_approval_rule(id: str, body: UpdateApprovalRuleRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_approval_rule(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return result


@router.delete("/approval-rules/{id}", status_code=204)
def delete_approval_rule(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_approval_rule(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval rule not found")
    return None