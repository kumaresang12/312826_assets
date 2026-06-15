from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import PlainTextResponse
from datetime import date

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    StepCreate, StepUpdate, StepResponse, StepListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse, TaskDetailResponse,
    TaskGroupedResponse, BulkStatusUpdate, BulkStatusResponse, StatusUpdate,
    UserResponse, UserListResponse,
    ChatCreate, ChatResponse, ChatListResponse, ChatDetailResponse,
    ChatMessageCreate, ChatMessageResponse,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoriteCreate, FavoriteResponse, FavoriteListResponse,
    DashboardStats, ActivityItem, NotificationResponse, NotificationListResponse,
    FilterOptions
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ==================== CLIENTS ====================

@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size, sort_by=sort_by, order=order)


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
    if not core.delete_client(store, client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# ==================== PROJECTS ====================

@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id, status=status,
                             page=page, page_size=page_size, sort_by=sort_by, order=order)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["clients"].get(body.client_id):
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# ==================== STEPS ====================

@router.get("/steps", response_model=StepListResponse)
def get_steps(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, search=search, project_id=project_id, page=page,
                          page_size=page_size, sort_by=sort_by, order=order)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["projects"].get(body.project_id):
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
    if not core.delete_step(store, step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    return Response(status_code=204)


# ==================== TASKS ====================

@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    due_date_from: Optional[date] = Query(default=None),
    due_date_to: Optional[date] = Query(default=None),
    tag: Optional[str] = Query(default=None),
    view: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, client_id=client_id, project_id=project_id,
        step_id=step_id, status=status, assignee_id=assignee_id, priority=priority,
        due_date_from=due_date_from, due_date_to=due_date_to, tag=tag,
        page=page, page_size=page_size, sort_by=sort_by, order=order
    )


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(store, search=search, client_id=client_id,
                                   project_id=project_id, status=status, clients_per_page=clients_per_page)


@router.get("/tasks/export")
def export_tasks(
    format: str = Query(default="csv"),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.export_tasks(store, format=format, client_id=client_id,
                               project_id=project_id, status=status)
    if format == "csv":
        return PlainTextResponse(content=result, media_type="text/csv")
    return result


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["steps"].get(body.step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    if body.assignee_id and not store["users"].get(body.assignee_id):
        raise HTTPException(status_code=404, detail="Assignee not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_detail(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.assignee_id and not store["users"].get(body.assignee_id):
        raise HTTPException(status_code=404, detail="Assignee not found")
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_task(store, task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.complete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}/status", response_model=TaskResponse)
def update_task_status(task_id: str, body: StatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/bulk/status", response_model=BulkStatusResponse)
def bulk_update_task_status(body: BulkStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_update_task_status(store, body.task_ids, body.status)


# ==================== USERS ====================

@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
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


# ==================== CHATS ====================

@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None),
    is_archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id and not store["projects"].get(body.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat_detail(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    if not store["chats"].get(chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, chat_id, body.content)


# ==================== MARKETPLACE ====================

@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(store, search=search, category=category,
                                       is_featured=is_featured, page=page, page_size=page_size)


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# ==================== FAVORITES ====================

@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    entity_exists = False
    if body.entity_type == "project":
        entity_exists = body.entity_id in store["projects"]
    elif body.entity_type == "chat":
        entity_exists = body.entity_id in store["chats"]
    elif body.entity_type == "marketplace_item":
        entity_exists = body.entity_id in store["marketplace_items"]
    
    if not entity_exists:
        raise HTTPException(status_code=404, detail="Entity not found")
    return core.add_favorite(store, body)


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.remove_favorite(store, favorite_id):
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)


# ==================== DASHBOARD ====================

@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=List[ActivityItem])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)


# ==================== NOTIFICATIONS ====================

@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, is_read=is_read, page=page, page_size=page_size)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# ==================== FILTERS ====================

@router.get("/filters/options", response_model=FilterOptions)
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_filter_options(store)