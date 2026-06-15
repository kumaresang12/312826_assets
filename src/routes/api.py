"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import Response

from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    TeamCreateRequest, TeamUpdateRequest, TeamResponse, TeamListResponse,
    TeamMemberAddRequest, TeamMemberResponse, TeamMemberListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskDetailResponse, TaskListResponse,
    TaskBulkUpdateRequest, TaskBulkUpdateResponse, TaskBulkDeleteRequest, TaskBulkDeleteResponse,
    TaskAssignmentCreateRequest, TaskAssignmentResponse, TaskAssignmentListResponse,
    TaskCommentCreateRequest, TaskCommentUpdateRequest, TaskCommentResponse, TaskCommentListResponse,
    TaskAttachmentResponse, TaskAttachmentListResponse,
    TaskWatcherAddRequest, TaskWatcherResponse, TaskWatcherListResponse,
    TaskDependencyCreateRequest, TaskDependencyResponse, TaskDependencyListResponse,
    TaskActivityListResponse,
    DashboardStatsResponse, RecentActivityResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadRequest, MarkAllReadResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
    EmailSettingsResponse, EmailSettingsUpdateRequest,
    ArchiveTasksResponse,
)

router = APIRouter()


# User Routes
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, role=role, team_id=team_id, search=search, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)


# Team Routes
@router.get("/teams", response_model=TeamListResponse)
def list_teams(
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_teams(store, search=search, page=page, page_size=page_size)


@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(body: TeamCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Team name already exists or lead not found")
    return result


@router.get("/teams/{team_id}", response_model=TeamResponse)
def get_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.put("/teams/{team_id}", response_model=TeamResponse)
def update_team(team_id: str, body: TeamUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team(store, team_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.delete("/teams/{team_id}", status_code=204)
def delete_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_team(store, team_id):
        raise HTTPException(status_code=404, detail="Team not found")
    return Response(status_code=204)


@router.get("/teams/{team_id}/members", response_model=TeamMemberListResponse)
def list_team_members(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_members(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.post("/teams/{team_id}/members", response_model=TeamMemberResponse, status_code=201)
def add_team_member(team_id: str, body: TeamMemberAddRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_team_member(store, team_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team or user not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/teams/{team_id}/members/{user_id}", status_code=204)
def remove_team_member(team_id: str, user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_team_member(store, team_id, user_id):
        raise HTTPException(status_code=404, detail="Team member not found")
    return Response(status_code=204)


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, status=status, search=search, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid owner or team")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    created_by_id: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, status=status, priority=priority, assignee_id=assignee_id,
        project_id=project_id, team_id=team_id, created_by_id=created_by_id,
        due_date_from=due_date_from, due_date_to=due_date_to, is_overdue=is_overdue,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid reference (user, project, or team)")
    return result


@router.post("/tasks/bulk", response_model=TaskBulkUpdateResponse)
def bulk_update_tasks(body: TaskBulkUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_update_tasks(store, body)


@router.delete("/tasks/bulk", response_model=TaskBulkDeleteResponse)
def bulk_delete_tasks(body: TaskBulkDeleteRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_delete_tasks(store, body)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_detail(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


# Task Assignment Routes
@router.get("/tasks/{task_id}/assignments", response_model=TaskAssignmentListResponse)
def list_task_assignments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_assignments(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/assignments", response_model=TaskAssignmentResponse, status_code=201)
def create_task_assignment(task_id: str, body: TaskAssignmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_assignment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/tasks/{task_id}/assignments/{assignment_id}", status_code=204)
def delete_task_assignment(task_id: str, assignment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task_assignment(store, task_id, assignment_id):
        raise HTTPException(status_code=404, detail="Assignment not found")
    return Response(status_code=204)


# Task Comment Routes
@router.get("/tasks/{task_id}/comments", response_model=TaskCommentListResponse)
def list_task_comments(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_comments(store, task_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/comments", response_model=TaskCommentResponse, status_code=201)
def create_task_comment(task_id: str, body: TaskCommentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_comment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or author not found")
    return result


@router.put("/tasks/{task_id}/comments/{comment_id}", response_model=TaskCommentResponse)
def update_task_comment(task_id: str, comment_id: str, body: TaskCommentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_comment(store, task_id, comment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    return result


@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=204)
def delete_task_comment(task_id: str, comment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task_comment(store, task_id, comment_id):
        raise HTTPException(status_code=404, detail="Comment not found")
    return Response(status_code=204)


# Task Attachment Routes
@router.get("/tasks/{task_id}/attachments", response_model=TaskAttachmentListResponse)
def list_task_attachments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_attachments(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/attachments", response_model=TaskAttachmentResponse, status_code=201)
async def create_task_attachment(
    task_id: str,
    file: UploadFile = File(...),
    uploaded_by_id: str = Form(...),
    store: dict[str, Any] = Depends(get_store),
):
    result = await core.create_task_attachment(store, task_id, file, uploaded_by_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/tasks/{task_id}/attachments/{attachment_id}")
def download_task_attachment(task_id: str, attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.download_task_attachment(store, task_id, attachment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return Response(content=result["content"], media_type=result["mime_type"], headers={"Content-Disposition": f'attachment; filename="{result["file_name"]}"'})


@router.delete("/tasks/{task_id}/attachments/{attachment_id}", status_code=204)
def delete_task_attachment(task_id: str, attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task_attachment(store, task_id, attachment_id):
        raise HTTPException(status_code=404, detail="Attachment not found")
    return Response(status_code=204)


# Task Watcher Routes
@router.get("/tasks/{task_id}/watchers", response_model=TaskWatcherListResponse)
def list_task_watchers(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_watchers(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/watchers", response_model=TaskWatcherResponse, status_code=201)
def add_task_watcher(task_id: str, body: TaskWatcherAddRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_task_watcher(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/tasks/{task_id}/watchers/{watcher_id}", status_code=204)
def remove_task_watcher(task_id: str, watcher_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_task_watcher(store, task_id, watcher_id):
        raise HTTPException(status_code=404, detail="Watcher not found")
    return Response(status_code=204)


# Task Dependency Routes
@router.get("/tasks/{task_id}/dependencies", response_model=TaskDependencyListResponse)
def list_task_dependencies(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_dependencies(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/dependencies", response_model=TaskDependencyResponse, status_code=201)
def create_task_dependency(task_id: str, body: TaskDependencyCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_dependency(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/tasks/{task_id}/dependencies/{dependency_id}", status_code=204)
def delete_task_dependency(task_id: str, dependency_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task_dependency(store, task_id, dependency_id):
        raise HTTPException(status_code=404, detail="Dependency not found")
    return Response(status_code=204)


# Task Activity Routes
@router.get("/tasks/{task_id}/activity", response_model=TaskActivityListResponse)
def list_task_activity(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_activity(store, task_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Worklist Routes
@router.get("/worklist/my-tasks", response_model=TaskListResponse)
def get_my_tasks(
    user_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_my_tasks(store, user_id=user_id, status=status, priority=priority, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/worklist/team/{team_id}", response_model=TaskListResponse)
def get_team_worklist(
    team_id: str,
    status: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_worklist(store, team_id=team_id, status=status, assignee_id=assignee_id, sort_by=sort_by, order=order, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.get("/worklist/project/{project_id}", response_model=TaskListResponse)
def get_project_worklist(
    project_id: str,
    status: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project_worklist(store, project_id=project_id, status=status, assignee_id=assignee_id, sort_by=sort_by, order=order, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    user_id: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, user_id=user_id, team_id=team_id, project_id=project_id)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    user_id: Optional[str] = Query(default=None),
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, user_id=user_id, limit=limit)


# Notification Routes
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: str = Query(...),
    is_read: Optional[bool] = Query(default=None),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, user_id=user_id, is_read=is_read, notification_type=type, page=page, page_size=page_size)


@router.put("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(body: MarkAllReadRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, body.user_id)


# Marketplace Routes
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def list_marketplace_items(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(store, category=category, search=search, page=page, page_size=page_size)


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Email Settings Routes
@router.get("/settings/email", response_model=EmailSettingsResponse)
def get_email_settings(user_id: str = Query(...), store: dict[str, Any] = Depends(get_store)):
    return core.get_email_settings(store, user_id)


@router.put("/settings/email", response_model=EmailSettingsResponse)
def update_email_settings(body: EmailSettingsUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_email_settings(store, body)


# Admin Routes
@router.post("/admin/archive-tasks", response_model=ArchiveTasksResponse)
def archive_old_tasks(store: dict[str, Any] = Depends(get_store)):
    return core.archive_old_tasks(store)