"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest, TaskStatusUpdateRequest, TaskAssignRequest,
    BulkAssignRequest, BulkStatusUpdateRequest, TaskResponse, TaskListResponse, BulkOperationResponse,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    CategoryCreateRequest, CategoryUpdateRequest, CategoryResponse, CategoryListResponse,
    CommentCreateRequest, CommentResponse, CommentListResponse,
    DashboardStatsResponse, ActivityListResponse,
    WorkloadReportResponse, CompletionReportResponse
)

router = APIRouter()


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all tasks with filtering and pagination."""
    return core.get_tasks(
        store,
        search=search,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        category_id=category_id,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        is_overdue=is_overdue,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new task."""
    result = core.create_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get task by ID."""
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update a task."""
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a task."""
    if not core.delete_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update task status."""
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}/assign", response_model=TaskResponse)
def assign_task(task_id: str, body: TaskAssignRequest, store: dict[str, Any] = Depends(get_store)):
    """Assign task to a user."""
    result = core.assign_task(store, task_id, body.assignee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/tasks/bulk-assign", response_model=BulkOperationResponse)
def bulk_assign_tasks(body: BulkAssignRequest, store: dict[str, Any] = Depends(get_store)):
    """Assign multiple tasks to a user."""
    return core.bulk_assign_tasks(store, body.task_ids, body.assignee_id)


@router.post("/tasks/bulk-status", response_model=BulkOperationResponse)
def bulk_update_status(body: BulkStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update status for multiple tasks."""
    return core.bulk_update_status(store, body.task_ids, body.status)


# User Routes
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all users."""
    return core.get_users(
        store,
        search=search,
        role=role,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new user."""
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get user by ID."""
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update a user."""
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a user."""
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Category Routes
@router.get("/categories", response_model=CategoryListResponse)
def get_categories(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all task categories."""
    return core.get_categories(store, search=search, page=page, page_size=page_size)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(body: CategoryCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Create a new category."""
    result = core.create_category(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get category by ID."""
    category = core.get_category(store, category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return category


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: str, body: CategoryUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    """Update a category."""
    result = core.update_category(store, category_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a category."""
    if not core.delete_category(store, category_id):
        raise HTTPException(status_code=404, detail="Category not found")
    return None


# Comment Routes
@router.get("/comments", response_model=CommentListResponse)
def get_comments(
    task_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List comments for a task."""
    return core.get_comments(store, task_id=task_id, page=page, page_size=page_size)


@router.post("/comments", response_model=CommentResponse, status_code=201)
def create_comment(body: CommentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    """Add a comment to a task."""
    result = core.create_comment(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/comments/{comment_id}", status_code=204)
def delete_comment(comment_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a comment."""
    if not core.delete_comment(store, comment_id):
        raise HTTPException(status_code=404, detail="Comment not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    """Get recent activity feed."""
    return core.get_recent_activity(store, limit=limit)


# Report Routes
@router.get("/reports/workload", response_model=WorkloadReportResponse)
def get_workload_report(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get workload distribution report."""
    return core.get_workload_report(store, date_from=date_from, date_to=date_to)


@router.get("/reports/completion", response_model=CompletionReportResponse)
def get_completion_report(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    group_by: str = Query(default="day"),
    store: dict[str, Any] = Depends(get_store),
):
    """Get task completion report."""
    return core.get_completion_report(store, date_from=date_from, date_to=date_to, group_by=group_by)