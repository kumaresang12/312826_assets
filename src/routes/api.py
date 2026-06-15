from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ProjectFavoriteRequest, ProjectArchiveRequest,
    StepCreate, StepUpdate, StepResponse, StepListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TaskGroupedResponse, TaskAssignRequest,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse, NotificationReadAllResponse,
    ChatCreate, ChatResponse, ChatDetailResponse, ChatListResponse,
    ChatArchiveRequest, ChatMessageCreate, ChatMessageResponse,
    DashboardStats, MarketplaceItemResponse, MarketplaceItemListResponse,
)
from src.services import core

router = APIRouter()


# Health
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Clients
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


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


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    is_archived: Optional[bool] = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store, search=search, client_id=client_id,
        is_favorite=is_favorite, is_archived=is_archived,
        page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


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


@router.patch("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(project_id: str, body: ProjectFavoriteRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_project_favorite(store, project_id, body.is_favorite)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def toggle_project_archive(project_id: str, body: ProjectArchiveRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_project_archive(store, project_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Steps
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, search=search, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_step(store, body)
    if result is None:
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
    if not core.delete_step(store, step_id):
        raise HTTPException(status_code=404, detail="Step not found")
    return Response(status_code=204)


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status, assignee_id=assignee_id,
        sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    assignee_id: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store, search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        assignee_id=assignee_id,
        clients_per_page=clients_per_page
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
            iter([result]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=tasks.csv"}
        )
    return result


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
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


@router.patch("/tasks/{task_id}/assign", response_model=TaskResponse)
def assign_task(task_id: str, body: TaskAssignRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_task(store, task_id, body.assignee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or User not found")
    return result


# Users
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)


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


# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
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


@router.patch("/notifications/read-all", response_model=NotificationReadAllResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    return core.mark_all_notifications_read(store)


# Chats
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: Optional[bool] = Query(default=False),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, is_archived=is_archived, search=search, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_chat(store, chat_id):
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def toggle_chat_archive(chat_id: str, body: ChatArchiveRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_chat_archive(store, chat_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, chat_id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Marketplace
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    is_featured: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category,
        is_featured=is_featured, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result