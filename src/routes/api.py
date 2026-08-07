from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    LoginRequest,
    LoginResponse,
    DashboardStats,
    RequestCreate,
    RequestUpdate,
    RequestResponse,
    RequestDetailResponse,
    RequestListResponse,
    BulkUpdateRequest,
    BulkUpdateResponse,
    CommentCreate,
    CommentUpdate,
    CommentResponse,
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
    CategoryReorderRequest,
    CategoryReorderResponse,
    UserCreate,
    UserUpdate,
    UserResponse,
    UserListResponse,
    SlaRuleCreate,
    SlaRuleUpdate,
    SlaRuleResponse,
    SettingsUpdate,
    SettingsResponse,
    HealthResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password, body.role)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/requests", response_model=RequestListResponse)
def get_requests(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    created_from: Optional[date] = Query(default=None),
    created_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_requests(
        store,
        search=search,
        status=status,
        priority=priority,
        category_id=category_id,
        assignee_id=assignee_id,
        created_from=created_from,
        created_to=created_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(body: RequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_request(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.patch("/requests/bulk", response_model=BulkUpdateResponse)
def bulk_update_requests(body: BulkUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.bulk_update_requests(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.get("/requests/{id}", response_model=RequestDetailResponse)
def get_request(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    return result


@router.put("/requests/{id}", response_model=RequestResponse)
def update_request(id: str, body: RequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/requests/{id}", status_code=204)
def delete_request(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_request(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Request not found")
    return None


@router.get("/requests/{id}/comments", response_model=List[CommentResponse])
def get_request_comments(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_request_comments(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Request not found")
    return result


@router.post("/requests/{id}/comments", response_model=CommentResponse, status_code=201)
def create_comment(id: str, body: CommentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_comment(store, id, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 404), detail=result["error"])
    return result


@router.put("/comments/{id}", response_model=CommentResponse)
def update_comment(id: str, body: CommentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_comment(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Comment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/comments/{id}", status_code=204)
def delete_comment(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_comment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None


@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_category(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.put("/categories/{id}", response_model=CategoryResponse)
def update_category(id: str, body: CategoryUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_category(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.delete("/categories/{id}", status_code=204)
def delete_category(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_category(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return None


@router.post("/categories/reorder", response_model=CategoryReorderResponse)
def reorder_categories(body: CategoryReorderRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reorder_categories(store, body.category_ids)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        role=role,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/sla-rules", response_model=List[SlaRuleResponse])
def get_sla_rules(store: dict[str, Any] = Depends(get_store)):
    return core.get_sla_rules(store)


@router.post("/sla-rules", response_model=SlaRuleResponse, status_code=201)
def create_sla_rule(body: SlaRuleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_sla_rule(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.put("/sla-rules/{id}", response_model=SlaRuleResponse)
def update_sla_rule(id: str, body: SlaRuleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_sla_rule(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return result


@router.delete("/sla-rules/{id}", status_code=204)
def delete_sla_rule(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_sla_rule(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="SLA rule not found")
    return None


@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)