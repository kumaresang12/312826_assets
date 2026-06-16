"""API routes for AIRE-Worklist."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
import io

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse, ProjectSearchResult,
    StepCreate, StepUpdate, StepResponse, StepListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse, TaskDetailResponse,
    TaskAssignment, GroupedTasksResponse,
    CommentCreate, CommentResponse,
    AttachmentResponse,
    UserUpdate, UserResponse, UserListResponse,
    DashboardStats, ActivityLogResponse,
    TemplateResponse, TemplateListResponse, UseTemplateRequest, UseTemplateResponse,
    FavoriteCreate, FavoriteResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatListResponse, ChatDetailResponse,
    ChatMessageCreate, ChatMessagePairResponse,
    NotificationResponse, NotificationListResponse,
)
from src.services import core

router = APIRouter()


# ============ CLIENTS ============

@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(client_id: str, body: ClientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_client(store, client_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_client(store, client_id)
    if not success:
        raise HTTPException(status_code=404, detail="Client not found")
    return None


# ============ PROJECTS ============

@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if body.owner_id and not store["users"].get(body.owner_id):
        raise HTTPException(status_code=404, detail="Owner user not found")
    return core.create_project(store, body)


@router.get("/projects/search", response_model=List[ProjectSearchResult])
def search_projects(
    q: str = Query(..., min_length=2),
    store: dict[str, Any] = Depends(get_store),
):
    return core.search_projects(store, q)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.owner_id and not store["users"].get(body.owner_id):
        raise HTTPException(status_code=404, detail="Owner user not found")
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ============ STEPS ============

@router.get("/steps", response_model=StepListResponse)
def list_steps(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, search=search, project_id=project_id, status=status, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    project = store["projects"].get(body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_step(store, body)


@router.get("/steps/{step_id}", response_model=StepResponse)
def get_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_step(store, step_id)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.put("/steps/{step_id}", response_model=StepResponse)
def update_step(step_id: str, body: StepUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_step(store, step_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_step(store, step_id)
    if not success:
        raise HTTPException(status_code=404, detail="Step not found")
    return None


# ============ TASKS ============

@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    view: Optional[str] = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, client_id=client_id, project_id=project_id,
        step_id=step_id, assigned_to=assigned_to, status=status, priority=priority,
        due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, view=view, page=page, page_size=page_size
    )


@router.get("/tasks/grouped", response_model=GroupedTasksResponse)
def list_tasks_grouped(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store, search=search, client_id=client_id, project_id=project_id,
        status=status, assigned_to=assigned_to, clients_per_page=clients_per_page
    )


@router.get("/tasks/export")
def export_tasks(
    format: str = Query(default="csv"),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.export_tasks(store, format=format, client_id=client_id, project_id=project_id, status=status)
    if format == "csv":
        return StreamingResponse(
            io.StringIO(result),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=tasks.csv"}
        )
    return result


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    step = store["steps"].get(body.step_id)
    if not step:
        raise HTTPException(status_code=404, detail="Step not found")
    if body.assigned_to and not store["users"].get(body.assigned_to):
        raise HTTPException(status_code=404, detail="Assignee user not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.step_id and not store["steps"].get(body.step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    if body.assigned_to and not store["users"].get(body.assigned_to):
        raise HTTPException(status_code=404, detail="Assignee user not found")
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.complete_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


@router.post("/tasks/{task_id}/reopen", response_model=TaskResponse)
def reopen_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.reopen_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "not_completed":
        raise HTTPException(status_code=422, detail="Task is not completed")
    return result


@router.post("/tasks/{task_id}/assign", response_model=TaskResponse)
def assign_task(task_id: str, body: TaskAssignment, store: dict[str, Any] = Depends(get_store)):
    if not store["users"].get(body.assigned_to):
        raise HTTPException(status_code=404, detail="Assignee user not found")
    result = core.assign_task(store, task_id, body.assigned_to)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# ============ COMMENTS ============

@router.get("/tasks/{task_id}/comments", response_model=List[CommentResponse])
def list_task_comments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not store["tasks"].get(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.get_task_comments(store, task_id)


@router.post("/tasks/{task_id}/comments", response_model=CommentResponse, status_code=201)
def create_task_comment(task_id: str, body: CommentCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["tasks"].get(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.create_task_comment(store, task_id, body)


# ============ ATTACHMENTS ============

@router.get("/tasks/{task_id}/attachments", response_model=List[AttachmentResponse])
def list_task_attachments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not store["tasks"].get(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return core.get_task_attachments(store, task_id)


@router.post("/tasks/{task_id}/attachments", response_model=AttachmentResponse, status_code=201)
async def upload_task_attachment(task_id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    if not store["tasks"].get(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Check file size (max 50MB)
    content = await file.read()
    if len(content) > 52428800:
        raise HTTPException(status_code=422, detail="File size exceeds 50MB limit")
    
    # Check attachment count
    existing = [a for a in store["attachments"].values() if a.get("task_id") == task_id]
    if len(existing) >= 10:
        raise HTTPException(status_code=422, detail="Maximum 10 attachments per task")
    
    return core.upload_task_attachment(store, task_id, file.filename, content, file.content_type)


@router.delete("/attachments/{attachment_id}", status_code=204)
def delete_attachment(attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_attachment(store, attachment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return None


# ============ USERS ============

@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, page=page, page_size=page_size)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# ============ DASHBOARD ============

@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=List[ActivityLogResponse])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# ============ MARKETPLACE ============

@router.get("/marketplace/templates", response_model=TemplateListResponse)
def list_marketplace_templates(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_templates(store, search=search, category=category, page=page, page_size=page_size)


@router.get("/marketplace/templates/{template_id}", response_model=TemplateResponse)
def get_marketplace_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_template(store, template_id)
    if not result:
        raise HTTPException(status_code=404, detail="Template not found")
    return result


@router.post("/marketplace/templates/{template_id}/use", response_model=UseTemplateResponse, status_code=201)
def use_marketplace_template(template_id: str, body: UseTemplateRequest, store: dict[str, Any] = Depends(get_store)):
    template = store["templates"].get(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return core.use_marketplace_template(store, template_id, body)


# ============ FAVORITES ============

@router.get("/favorites", response_model=List[FavoriteResponse])
def list_favorites(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, type=type)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    # Validate resource exists
    if body.resource_type == "project" and not store["projects"].get(body.resource_id):
        raise HTTPException(status_code=422, detail="Project not found")
    elif body.resource_type == "task" and not store["tasks"].get(body.resource_id):
        raise HTTPException(status_code=422, detail="Task not found")
    elif body.resource_type == "template" and not store["templates"].get(body.resource_id):
        raise HTTPException(status_code=422, detail="Template not found")
    
    result = core.add_favorite(store, body)
    if result == "already_exists":
        raise HTTPException(status_code=422, detail="Already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ============ CHATS ============

@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, archived=archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_chat(store, chat_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessagePairResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["chats"].get(chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, chat_id, body)


# ============ NOTIFICATIONS ============

@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, unread_only=unread_only, page=page, page_size=page_size)


@router.get("/notifications/count")
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)