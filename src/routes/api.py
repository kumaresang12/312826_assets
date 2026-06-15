from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreate, UserUpdate, User, UserListResponse,
    TeamCreate, TeamUpdate, Team, TeamListResponse, TeamMemberAdd, TeamMember, TeamMemberListResponse,
    ProjectCreate, ProjectUpdate, Project, ProjectListResponse,
    TaskCreate, TaskUpdate, Task, TaskDetail, TaskListResponse, TaskStatusUpdate,
    TaskAssignmentCreate, TaskAssignment, TaskAssignmentListResponse,
    TaskCommentCreate, TaskCommentUpdate, TaskComment, TaskCommentListResponse,
    TaskAttachmentCreate, TaskAttachment, TaskAttachmentListResponse,
    TaskWatcherAdd, TaskWatcher, TaskWatcherListResponse,
    TaskDependencyAdd, TaskDependency, TaskDependencyListResponse,
    ActivityLogListResponse,
    WorklistResponse,
    DashboardStats,
    Notification, NotificationListResponse, MarkAllReadRequest, MarkAllReadResponse,
    EmailSettings, EmailSettingsUpdate,
    MarketplaceItem, MarketplaceItemListResponse,
)

router = APIRouter()


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, is_active=is_active, page=page, page_size=page_size)


@router.post("/users", response_model=User, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=User)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=User)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Team endpoints
@router.get("/teams", response_model=TeamListResponse)
def list_teams(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_teams(store, search=search, page=page, page_size=page_size)


@router.post("/teams", response_model=Team, status_code=201)
def create_team(body: TeamCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead user not found")
    return result


@router.get("/teams/{team_id}", response_model=Team)
def get_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.put("/teams/{team_id}", response_model=Team)
def update_team(team_id: str, body: TeamUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team(store, team_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.delete("/teams/{team_id}", status_code=204)
def delete_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team(store, team_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team not found")
    return None


@router.get("/teams/{team_id}/members", response_model=TeamMemberListResponse)
def list_team_members(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_team_members(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.post("/teams/{team_id}/members", response_model=TeamMember, status_code=201)
def add_team_member(team_id: str, body: TeamMemberAdd, store: dict[str, Any] = Depends(get_store)):
    result = core.add_team_member(store, team_id, body.user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team or user not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="User already a member of this team")
    return result


@router.delete("/teams/{team_id}/members/{user_id}", status_code=204)
def remove_team_member(team_id: str, user_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_team_member(store, team_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    owner_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, status=status, owner_id=owner_id, page=page, page_size=page_size)


@router.post("/projects", response_model=Project, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Owner not found")
    return result


@router.get("/projects/{project_id}", response_model=Project)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=Project)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    created_by_id: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, status=status, priority=priority, project_id=project_id,
        assignee_id=assignee_id, created_by_id=created_by_id, due_date_from=due_date_from,
        due_date_to=due_date_to, is_overdue=is_overdue, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/tasks", response_model=Task, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Creator or project not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskDetail)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_detail(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=Task)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/status", response_model=Task)
def update_task_status(task_id: str, body: TaskStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_status(store, task_id, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Task Assignments
@router.get("/tasks/{task_id}/assignments", response_model=TaskAssignmentListResponse)
def list_task_assignments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_task_assignments(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/assignments", response_model=TaskAssignment, status_code=201)
def create_task_assignment(task_id: str, body: TaskAssignmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_assignment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="User already assigned to this task")
    return result


@router.delete("/tasks/{task_id}/assignments/{assignment_id}", status_code=204)
def delete_task_assignment(task_id: str, assignment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task_assignment(store, task_id, assignment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return None


# Task Comments
@router.get("/tasks/{task_id}/comments", response_model=TaskCommentListResponse)
def list_task_comments(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_task_comments(store, task_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/comments", response_model=TaskComment, status_code=201)
def create_task_comment(task_id: str, body: TaskCommentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_comment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    return result


@router.put("/tasks/{task_id}/comments/{comment_id}", response_model=TaskComment)
def update_task_comment(task_id: str, comment_id: str, body: TaskCommentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_comment(store, task_id, comment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    return result


@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=204)
def delete_task_comment(task_id: str, comment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task_comment(store, task_id, comment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Comment not found")
    return None


# Task Attachments
@router.get("/tasks/{task_id}/attachments", response_model=TaskAttachmentListResponse)
def list_task_attachments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_task_attachments(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/attachments", response_model=TaskAttachment, status_code=201)
def create_task_attachment(task_id: str, body: TaskAttachmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task_attachment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    return result


@router.delete("/tasks/{task_id}/attachments/{attachment_id}", status_code=204)
def delete_task_attachment(task_id: str, attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task_attachment(store, task_id, attachment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return None


# Task Watchers
@router.get("/tasks/{task_id}/watchers", response_model=TaskWatcherListResponse)
def list_task_watchers(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_task_watchers(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/watchers", response_model=TaskWatcher, status_code=201)
def add_task_watcher(task_id: str, body: TaskWatcherAdd, store: dict[str, Any] = Depends(get_store)):
    result = core.add_task_watcher(store, task_id, body.user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or user not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="User already watching this task")
    return result


@router.delete("/tasks/{task_id}/watchers/{watcher_id}", status_code=204)
def remove_task_watcher(task_id: str, watcher_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_task_watcher(store, task_id, watcher_id)
    if not success:
        raise HTTPException(status_code=404, detail="Watcher not found")
    return None


# Task Dependencies
@router.get("/tasks/{task_id}/dependencies", response_model=TaskDependencyListResponse)
def list_task_dependencies(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_task_dependencies(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/dependencies", response_model=TaskDependency, status_code=201)
def add_task_dependency(task_id: str, body: TaskDependencyAdd, store: dict[str, Any] = Depends(get_store)):
    result = core.add_task_dependency(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "self":
        raise HTTPException(status_code=422, detail="Task cannot depend on itself")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Dependency already exists")
    return result


@router.delete("/tasks/{task_id}/dependencies/{dependency_id}", status_code=204)
def remove_task_dependency(task_id: str, dependency_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_task_dependency(store, task_id, dependency_id)
    if not success:
        raise HTTPException(status_code=404, detail="Dependency not found")
    return None


# Task Activity
@router.get("/tasks/{task_id}/activity", response_model=ActivityLogListResponse)
def list_task_activity(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_task_activity(store, task_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Worklist endpoints
@router.get("/worklist/my", response_model=WorklistResponse)
def get_my_worklist(
    user_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_my_worklist(
        store, user_id=user_id, status=status, priority=priority, is_overdue=is_overdue,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/worklist/team/{team_id}", response_model=WorklistResponse)
def get_team_worklist(
    team_id: str,
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_worklist(
        store, team_id=team_id, status=status, priority=priority, assignee_id=assignee_id,
        is_overdue=is_overdue, sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.get("/worklist/project/{project_id}", response_model=WorklistResponse)
def get_project_worklist(
    project_id: str,
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project_worklist(
        store, project_id=project_id, status=status, priority=priority, assignee_id=assignee_id,
        is_overdue=is_overdue, sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    user_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, user_id=user_id)


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: str = Query(...),
    is_read: Optional[bool] = Query(default=None),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(store, user_id=user_id, is_read=is_read, notification_type=type, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=Notification)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(body: MarkAllReadRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, body.user_id)


# Email Settings
@router.get("/email/settings", response_model=EmailSettings)
def get_email_settings(user_id: str = Query(...), store: dict[str, Any] = Depends(get_store)):
    result = core.get_email_settings(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/email/settings", response_model=EmailSettings)
def update_email_settings(body: EmailSettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_email_settings(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def list_marketplace_items(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_marketplace_items(
        store, search=search, category=category, is_featured=is_featured,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItem)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result