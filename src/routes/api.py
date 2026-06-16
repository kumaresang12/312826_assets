from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
import io
import csv

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse, ProjectSummary,
    StepCreate, StepUpdate, StepResponse, StepListResponse,
    TaskCreate, TaskUpdate, TaskAssign, TaskResponse, TaskListResponse, TaskGroupedResponse,
    TaskWatcherResponse,
    CommentCreate, CommentUpdate, CommentResponse, CommentListResponse,
    AttachmentResponse,
    ActivityLogResponse, ActivityLogListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DashboardStats,
    TemplateResponse, TemplateApply, TemplateListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    ChatCreate, ChatUpdate, ChatResponse, ChatListResponse,
    ChatMessageCreate, ChatMessageResponse, ChatMessageListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse, MarkAllReadResponse,
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ==================== CLIENTS ====================
@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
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
    success, error = core.delete_client(store, client_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if error == "has_projects":
        raise HTTPException(status_code=422, detail="Cannot delete client with associated projects")
    return None


# ==================== PROJECTS ====================
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_project(store, body)
    if error == "client_not_found":
        raise HTTPException(status_code=404, detail="Client not found")
    if error == "owner_not_found":
        raise HTTPException(status_code=422, detail="Owner user not found")
    return result


@router.get("/projects/search", response_model=List[ProjectSummary])
def search_projects(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.search_projects(store, q=q, limit=limit)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_project(store, project_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if error == "owner_not_found":
        raise HTTPException(status_code=422, detail="Owner user not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ==================== STEPS ====================
@router.get("/steps", response_model=StepListResponse)
def list_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="order_index"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_step(store, body)
    if error == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    return result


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


# ==================== TASKS ====================
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    view: str = Query(default="flat"),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(store, search=search, client_id=client_id, project_id=project_id, step_id=step_id,
                          status=status, assigned_to=assigned_to, priority=priority, view=view,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def list_tasks_grouped(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(store, search=search, client_id=client_id, project_id=project_id, status=status, clients_per_page=clients_per_page)


@router.get("/tasks/export")
def export_tasks(
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    tasks = core.export_tasks(store, client_id=client_id, project_id=project_id, status=status)
    if format == "json":
        return tasks
    output = io.StringIO()
    if tasks:
        writer = csv.DictWriter(output, fieldnames=tasks[0].keys())
        writer.writeheader()
        writer.writerows(tasks)
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks_export.csv"}
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_task(store, body)
    if error == "step_not_found":
        raise HTTPException(status_code=404, detail="Step not found")
    if error == "assignee_not_found":
        raise HTTPException(status_code=422, detail="Assigned user not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_task(store, task_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if error == "step_not_found":
        raise HTTPException(status_code=422, detail="Step not found")
    if error == "assignee_not_found":
        raise HTTPException(status_code=422, detail="Assigned user not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.complete_task(store, task_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if error == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


@router.post("/tasks/{task_id}/assign", response_model=TaskResponse)
def assign_task(task_id: str, body: TaskAssign, store: dict[str, Any] = Depends(get_store)):
    result, error = core.assign_task(store, task_id, body.assigned_to)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if error == "user_not_found":
        raise HTTPException(status_code=422, detail="User not found")
    return result


# ==================== TASK WATCHERS ====================
@router.post("/tasks/{task_id}/watch", response_model=TaskWatcherResponse, status_code=201)
def watch_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.watch_task(store, task_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if error == "already_watching":
        raise HTTPException(status_code=422, detail="Already watching this task")
    return result


@router.delete("/tasks/{task_id}/watch", status_code=204)
def unwatch_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.unwatch_task(store, task_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Not watching this task")
    return None


# ==================== COMMENTS ====================
@router.get("/tasks/{task_id}/comments", response_model=CommentListResponse)
def list_task_comments(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.get_comments(store, task_id, page=page, page_size=page_size)
    if error == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/comments", response_model=CommentResponse, status_code=201)
def create_task_comment(task_id: str, body: CommentCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_comment(store, task_id, body)
    if error == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/tasks/{task_id}/comments/{comment_id}", response_model=CommentResponse)
def get_task_comment(task_id: str, comment_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.get_comment(store, task_id, comment_id)
    if error:
        raise HTTPException(status_code=404, detail="Comment not found")
    return result


@router.put("/tasks/{task_id}/comments/{comment_id}", response_model=CommentResponse)
def update_task_comment(task_id: str, comment_id: str, body: CommentUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_comment(store, task_id, comment_id, body)
    if error:
        raise HTTPException(status_code=404, detail="Comment not found")
    return result


@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=204)
def delete_task_comment(task_id: str, comment_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_comment(store, task_id, comment_id)
    if error:
        raise HTTPException(status_code=404, detail="Comment not found")
    return None


# ==================== ATTACHMENTS ====================
@router.get("/tasks/{task_id}/attachments", response_model=List[AttachmentResponse])
def list_task_attachments(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.get_attachments(store, task_id)
    if error == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/attachments", response_model=AttachmentResponse, status_code=201)
def upload_task_attachment(task_id: str, file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    result, error = core.upload_attachment(store, task_id, file)
    if error == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if error == "file_too_large":
        raise HTTPException(status_code=422, detail="File exceeds 50MB limit")
    if error == "too_many_attachments":
        raise HTTPException(status_code=422, detail="Maximum 10 attachments per task")
    return result


@router.delete("/tasks/{task_id}/attachments/{attachment_id}", status_code=204)
def delete_task_attachment(task_id: str, attachment_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_attachment(store, task_id, attachment_id)
    if error:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return None


# ==================== ACTIVITY ====================
@router.get("/tasks/{task_id}/activity", response_model=ActivityLogListResponse)
def list_task_activity(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.get_task_activity(store, task_id, page=page, page_size=page_size)
    if error == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# ==================== USERS ====================
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_user(store, body)
    if error == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.put("/users/me", response_model=UserResponse)
def update_current_user(body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_current_user(store, body)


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


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_user(store, user_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if error == "has_tasks":
        raise HTTPException(status_code=422, detail="Cannot delete user with assigned tasks")
    return None


# ==================== DASHBOARD ====================
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=List[ActivityLogResponse])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# ==================== MARKETPLACE ====================
@router.get("/marketplace/templates", response_model=TemplateListResponse)
def list_marketplace_templates(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_templates(store, search=search, category=category, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/marketplace/templates/{template_id}", response_model=TemplateResponse)
def get_marketplace_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_template(store, template_id)
    if not result:
        raise HTTPException(status_code=404, detail="Template not found")
    return result


@router.post("/marketplace/templates/{template_id}/apply", response_model=ProjectResponse, status_code=201)
def apply_marketplace_template(template_id: str, body: TemplateApply, store: dict[str, Any] = Depends(get_store)):
    result, error = core.apply_template(store, template_id, body)
    if error == "template_not_found":
        raise HTTPException(status_code=404, detail="Template not found")
    if error == "client_not_found":
        raise HTTPException(status_code=422, detail="Client not found")
    return result


# ==================== FAVORITES ====================
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=item_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.add_favorite(store, body)
    if error == "item_not_found":
        raise HTTPException(status_code=422, detail="Item not found")
    if error == "duplicate":
        raise HTTPException(status_code=422, detail="Item already in favorites")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ==================== CHATS ====================
@router.get("/chats", response_model=ChatListResponse)
def list_chats(
    search: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatResponse)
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


@router.get("/chats/{chat_id}/messages", response_model=ChatMessageListResponse)
def list_chat_messages(
    chat_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result, error = core.get_chat_messages(store, chat_id, page=page, page_size=page_size)
    if error == "chat_not_found":
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.send_chat_message(store, chat_id, body)
    if error == "chat_not_found":
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# ==================== NOTIFICATIONS ====================
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_count(store)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)