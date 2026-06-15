from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest, TaskBulkUpdateRequest,
    TaskAssignRequest, TaskStatusUpdateRequest, TaskResponse,
    TaskDetailResponse, TaskListResponse, BulkUpdateResponse,
    CommentCreateRequest, CommentUpdateRequest, CommentResponse, CommentListResponse,
    AttachmentResponse, AttachmentListResponse,
    TaskHistoryListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse,
    ProjectDetailResponse, ProjectListResponse,
    UserResponse, UserListResponse,
    TagCreateRequest, TagResponse, TagListResponse,
    TaskViewCreateRequest, TaskViewUpdateRequest, TaskViewResponse, TaskViewListResponse,
    DashboardStatsResponse, ActivityListResponse
)

router = APIRouter()

# Default user ID for operations (simulating authenticated user)
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    created_by_id: Optional[str] = Query(default=None),
    tags: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, status=status, priority=priority,
        assigned_to_id=assigned_to_id, project_id=project_id,
        created_by_id=created_by_id, tags=tags,
        due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, page=page, limit=limit
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_task(store, body, DEFAULT_USER_ID)


@router.patch("/tasks/bulk", response_model=BulkUpdateResponse)
def bulk_update_tasks(
    body: TaskBulkUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.bulk_update_tasks(store, body, DEFAULT_USER_ID)


@router.get("/tasks/{id}", response_model=TaskDetailResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, id, body, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{id}/assign", response_model=TaskResponse)
def assign_task(
    id: str,
    body: TaskAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_task(store, id, body.user_id, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if result == "inactive":
        raise HTTPException(status_code=422, detail="User is not active")
    return result


@router.post("/tasks/{id}/unassign", response_model=TaskResponse)
def unassign_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.unassign_task(store, id, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{id}/status", response_model=TaskResponse)
def update_task_status(
    id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, id, body.status, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "invalid_transition":
        raise HTTPException(status_code=422, detail="Invalid status transition")
    return result


@router.get("/tasks/{id}/history", response_model=TaskHistoryListResponse)
def get_task_history(
    id: str,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_history(store, id, page, limit)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/tasks/{id}/comments", response_model=CommentListResponse)
def list_task_comments(
    id: str,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_comments(store, id, page, limit)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{id}/comments", response_model=CommentResponse, status_code=201)
def create_task_comment(
    id: str,
    body: CommentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_comment(store, id, body, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "user_not_found":
        raise HTTPException(status_code=404, detail="Mentioned user not found")
    return result


@router.get("/tasks/{id}/attachments", response_model=AttachmentListResponse)
def list_task_attachments(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_attachments(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{id}/attachments", response_model=AttachmentResponse, status_code=201)
def upload_task_attachment(
    id: str,
    file: UploadFile = File(...),
    description: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.upload_attachment(store, id, file, description, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "file_too_large":
        raise HTTPException(status_code=422, detail="File size exceeds 10MB limit")
    return result


# Attachment Endpoints
@router.delete("/attachments/{id}", status_code=204)
def delete_attachment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_attachment(store, id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return None


# Comment Endpoints
@router.put("/comments/{id}", response_model=CommentResponse)
def update_comment(
    id: str,
    body: CommentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_comment(store, id, body, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    if result == "forbidden":
        raise HTTPException(status_code=403, detail="Only author can edit comment")
    return result


@router.delete("/comments/{id}", status_code=204)
def delete_comment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_comment(store, id, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    if result == "forbidden":
        raise HTTPException(status_code=403, detail="Permission denied")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, status=status, page=page, limit=limit)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body)


@router.get("/projects/{id}", response_model=ProjectDetailResponse)
def get_project(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=50, ge=1, le=100),
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_users(store, search=search, role=role, page=page, limit=limit)


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Tag Endpoints
@router.get("/tags", response_model=TagListResponse)
def list_tags(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tags(store, search=search)


@router.post("/tags", response_model=TagResponse, status_code=201)
def create_tag(
    body: TagCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_tag(store, body)
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Tag name already exists")
    return result


@router.delete("/tags/{id}", status_code=204)
def delete_tag(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_tag(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Tag not found")
    return None


# Task View Endpoints
@router.get("/task-views", response_model=TaskViewListResponse)
def list_task_views(
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_task_views(store, DEFAULT_USER_ID)


@router.post("/task-views", response_model=TaskViewResponse, status_code=201)
def create_task_view(
    body: TaskViewCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_task_view(store, body, DEFAULT_USER_ID)


@router.put("/task-views/{id}", response_model=TaskViewResponse)
def update_task_view(
    id: str,
    body: TaskViewUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_view(store, id, body, DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task view not found")
    return result


@router.delete("/task-views/{id}", status_code=204)
def delete_task_view(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task_view(store, id, DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Task view not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, project_id=project_id)


@router.get("/dashboard/my-tasks", response_model=TaskListResponse)
def get_my_tasks(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_my_tasks(store, DEFAULT_USER_ID, limit=limit)


@router.get("/dashboard/overdue-tasks", response_model=TaskListResponse)
def get_overdue_tasks(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_overdue_tasks(store, limit=limit)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)