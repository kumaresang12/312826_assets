from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.services import core
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    TeamCreateRequest, TeamUpdateRequest, TeamResponse, TeamListResponse,
    TeamMemberAddRequest, TeamMemberResponse, TeamMemberListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskDetailResponse, TaskListResponse,
    TaskAssignmentCreateRequest, TaskAssignmentResponse, TaskAssignmentListResponse,
    TaskCommentCreateRequest, TaskCommentUpdateRequest, TaskCommentResponse, TaskCommentListResponse,
    TaskAttachmentCreateRequest, TaskAttachmentResponse, TaskAttachmentListResponse,
    TaskWatcherAddRequest, TaskWatcherResponse, TaskWatcherListResponse,
    TaskDependencyCreateRequest, TaskDependencyResponse, TaskDependencyListResponse,
    TaskActivityListResponse,
    WorklistResponse,
    DashboardStatsResponse,
    MarketplaceItemCreateRequest, MarketplaceItemUpdateRequest, MarketplaceItemResponse, MarketplaceItemListResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadRequest, MarkAllReadResponse,
    TestEmailRequest, TestEmailResponse,
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ============ USERS ============

@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, role=role, team_id=team_id, is_active=is_active,
                          search=search, page=page, page_size=page_size)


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
    success = core.delete_user(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# ============ TEAMS ============

@router.get("/teams", response_model=TeamListResponse)
def list_teams(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_teams(store, search=search, page=page, page_size=page_size)


@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(body: TeamCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_user(store, body.lead_id):
        raise HTTPException(status_code=404, detail="Lead user not found")
    result = core.create_team(store, body)
    return result


@router.get("/teams/{team_id}", response_model=TeamResponse)
def get_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.put("/teams/{team_id}", response_model=TeamResponse)
def update_team(team_id: str, body: TeamUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.lead_id and not core.get_user(store, body.lead_id):
        raise HTTPException(status_code=404, detail="Lead user not found")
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
    if not core.get_team(store, team_id):
        raise HTTPException(status_code=404, detail="Team not found")
    return core.list_team_members(store, team_id)


@router.post("/teams/{team_id}/members", response_model=TeamMemberResponse, status_code=201)
def add_team_member(team_id: str, body: TeamMemberAddRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_team(store, team_id):
        raise HTTPException(status_code=404, detail="Team not found")
    if not core.get_user(store, body.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    result = core.add_team_member(store, team_id, body.user_id)
    if result is None:
        raise HTTPException(status_code=400, detail="User already a member of this team")
    return result


@router.delete("/teams/{team_id}/members/{user_id}", status_code=204)
def remove_team_member(team_id: str, user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_team(store, team_id):
        raise HTTPException(status_code=404, detail="Team not found")
    success = core.remove_team_member(store, team_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# ============ PROJECTS ============

@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    status: Optional[str] = Query(default=None),
    owner_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, status=status, owner_id=owner_id, search=search,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_user(store, body.owner_id):
        raise HTTPException(status_code=404, detail="Owner user not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.owner_id and not core.get_user(store, body.owner_id):
        raise HTTPException(status_code=404, detail="Owner user not found")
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


# ============ TASKS ============

@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    project_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    created_by_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    is_overdue: Optional[bool] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, project_id=project_id, assignee_id=assignee_id, created_by_id=created_by_id,
        status=status, priority=priority, search=search, is_overdue=is_overdue,
        due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_project(store, body.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    if not core.get_user(store, body.created_by_id):
        raise HTTPException(status_code=404, detail="Created by user not found")
    if body.assignee_id and not core.get_user(store, body.assignee_id):
        raise HTTPException(status_code=404, detail="Assignee user not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_detail(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.assignee_id and not core.get_user(store, body.assignee_id):
        raise HTTPException(status_code=404, detail="Assignee user not found")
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


# ============ TASK ASSIGNMENTS ============

@router.get("/tasks/{task_id}/assignments", response_model=TaskAssignmentListResponse)
def list_task_assignments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_assignments(store, task_id)


@router.post("/tasks/{task_id}/assignments", response_model=TaskAssignmentResponse, status_code=201)
def create_task_assignment(task_id: str, body: TaskAssignmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if not core.get_user(store, body.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    if not core.get_user(store, body.assigned_by_id):
        raise HTTPException(status_code=404, detail="Assigned by user not found")
    result = core.create_task_assignment(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=400, detail="User already assigned to this task")
    return result


@router.delete("/tasks/{task_id}/assignments/{assignment_id}", status_code=204)
def delete_task_assignment(task_id: str, assignment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    success = core.delete_task_assignment(store, task_id, assignment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return None


# ============ TASK COMMENTS ============

@router.get("/tasks/{task_id}/comments", response_model=TaskCommentListResponse)
def list_task_comments(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_comments(store, task_id, page=page, page_size=page_size)


@router.post("/tasks/{task_id}/comments", response_model=TaskCommentResponse, status_code=201)
def create_task_comment(task_id: str, body: TaskCommentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if not core.get_user(store, body.author_id):
        raise HTTPException(status_code=404, detail="Author user not found")
    return core.create_task_comment(store, task_id, body)


@router.put("/tasks/{task_id}/comments/{comment_id}", response_model=TaskCommentResponse)
def update_task_comment(task_id: str, comment_id: str, body: TaskCommentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    result = core.update_task_comment(store, task_id, comment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    return result


@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=204)
def delete_task_comment(task_id: str, comment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    success = core.delete_task_comment(store, task_id, comment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Comment not found")
    return None


# ============ TASK ATTACHMENTS ============

@router.get("/tasks/{task_id}/attachments", response_model=TaskAttachmentListResponse)
def list_task_attachments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_attachments(store, task_id)


@router.post("/tasks/{task_id}/attachments", response_model=TaskAttachmentResponse, status_code=201)
def create_task_attachment(task_id: str, body: TaskAttachmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if not core.get_user(store, body.uploaded_by_id):
        raise HTTPException(status_code=404, detail="Uploaded by user not found")
    return core.create_task_attachment(store, task_id, body)


@router.delete("/tasks/{task_id}/attachments/{attachment_id}", status_code=204)
def delete_task_attachment(task_id: str, attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    success = core.delete_task_attachment(store, task_id, attachment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return None


# ============ TASK WATCHERS ============

@router.get("/tasks/{task_id}/watchers", response_model=TaskWatcherListResponse)
def list_task_watchers(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_watchers(store, task_id)


@router.post("/tasks/{task_id}/watchers", response_model=TaskWatcherResponse, status_code=201)
def add_task_watcher(task_id: str, body: TaskWatcherAddRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if not core.get_user(store, body.user_id):
        raise HTTPException(status_code=404, detail="User not found")
    result = core.add_task_watcher(store, task_id, body.user_id)
    if result is None:
        raise HTTPException(status_code=400, detail="User already watching this task")
    return result


@router.delete("/tasks/{task_id}/watchers/{watcher_id}", status_code=204)
def remove_task_watcher(task_id: str, watcher_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    success = core.remove_task_watcher(store, task_id, watcher_id)
    if not success:
        raise HTTPException(status_code=404, detail="Watcher not found")
    return None


# ============ TASK DEPENDENCIES ============

@router.get("/tasks/{task_id}/dependencies", response_model=TaskDependencyListResponse)
def list_task_dependencies(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_dependencies(store, task_id)


@router.post("/tasks/{task_id}/dependencies", response_model=TaskDependencyResponse, status_code=201)
def create_task_dependency(task_id: str, body: TaskDependencyCreateRequest, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    if not core.get_task(store, body.depends_on_task_id):
        raise HTTPException(status_code=404, detail="Depends on task not found")
    if task_id == body.depends_on_task_id:
        raise HTTPException(status_code=400, detail="Task cannot depend on itself")
    result = core.create_task_dependency(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Dependency already exists or would create a cycle")
    return result


@router.delete("/tasks/{task_id}/dependencies/{dependency_id}", status_code=204)
def delete_task_dependency(task_id: str, dependency_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    success = core.delete_task_dependency(store, task_id, dependency_id)
    if not success:
        raise HTTPException(status_code=404, detail="Dependency not found")
    return None


# ============ TASK ACTIVITY ============

@router.get("/tasks/{task_id}/activity", response_model=TaskActivityListResponse)
def list_task_activity(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.list_task_activity(store, task_id, page=page, page_size=page_size)


# ============ WORKLIST ============

@router.get("/worklist/my-tasks", response_model=WorklistResponse)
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
        store, user_id=user_id, status=status, priority=priority,
        is_overdue=is_overdue, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/worklist/team", response_model=WorklistResponse)
def get_team_worklist(
    team_id: str = Query(...),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_team(store, team_id):
        raise HTTPException(status_code=404, detail="Team not found")
    return core.get_team_worklist(
        store, team_id=team_id, assignee_id=assignee_id, status=status,
        priority=priority, is_overdue=is_overdue, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/worklist/project", response_model=WorklistResponse)
def get_project_worklist(
    project_id: str = Query(...),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    if not core.get_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return core.get_project_worklist(
        store, project_id=project_id, assignee_id=assignee_id, status=status,
        priority=priority, is_overdue=is_overdue, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


# ============ DASHBOARD ============

@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    user_id: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, user_id=user_id, team_id=team_id, project_id=project_id)


# ============ MARKETPLACE ============

@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def list_marketplace_items(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    is_featured: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, category=category, search=search, is_featured=is_featured,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/marketplace/items", response_model=MarketplaceItemResponse, status_code=201)
def create_marketplace_item(body: MarketplaceItemCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_marketplace_item(store, body)


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.put("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def update_marketplace_item(item_id: str, body: MarketplaceItemUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_marketplace_item(store, item_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.delete("/marketplace/items/{item_id}", status_code=204)
def delete_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_marketplace_item(store, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return None


# ============ NOTIFICATIONS ============

@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: str = Query(...),
    is_read: Optional[bool] = Query(default=None),
    type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_notifications(
        store, user_id=user_id, is_read=is_read, notification_type=type,
        page=page, page_size=page_size
    )


@router.put("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(body: MarkAllReadRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store, body.user_id)


# ============ EMAIL ============

@router.post("/email/send-test", response_model=TestEmailResponse)
def send_test_email(body: TestEmailRequest, store: dict[str, Any] = Depends(get_store)):
    return core.send_test_email(body)