from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ProjectFavoriteUpdate, ProjectArchiveUpdate,
    StepCreate, StepUpdate, StepResponse, StepListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TaskGroupedResponse, TaskAssignUpdate,
    UserResponse, UserListResponse,
    NotificationResponse, NotificationListResponse,
    NotificationCountResponse, NotificationReadAllResponse,
    ChatCreate, ChatResponse, ChatListResponse, ChatArchiveUpdate,
    ChatWithMessagesResponse, ChatMessageCreate, ChatMessagePairResponse,
    DashboardStatsResponse,
    MarketplaceItemResponse, MarketplaceItemListResponse,
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Client endpoints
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


@router.get("/clients/{id}", response_model=ClientResponse)
def get_client(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{id}", response_model=ClientResponse)
def update_client(id: str, body: ClientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_client(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{id}", status_code=204)
def delete_client(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_client(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Client not found")
    return Response(status_code=204)


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    is_archived: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        client_id=client_id,
        is_favorite=is_favorite,
        is_archived=is_archived,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(id: str, body: ProjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{id}", status_code=204)
def delete_project(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.patch("/projects/{id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(id: str, body: ProjectFavoriteUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_project_favorite(store, id, body.is_favorite)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.patch("/projects/{id}/archive", response_model=ProjectResponse)
def toggle_project_archive(id: str, body: ProjectArchiveUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_project_archive(store, id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Step endpoints
@router.get("/steps", response_model=StepListResponse)
def get_steps(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, project_id=project_id, page=page, page_size=page_size)


@router.post("/steps", response_model=StepResponse, status_code=201)
def create_step(body: StepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_step(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/steps/{id}", response_model=StepResponse)
def get_step(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_step(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.put("/steps/{id}", response_model=StepResponse)
def update_step(id: str, body: StepUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_step(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{id}", status_code=204)
def delete_step(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_step(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Step not found")
    return Response(status_code=204)


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    view: str = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        step_id=step_id,
        assignee_id=assignee_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        assignee_id=assignee_id,
        clients_per_page=clients_per_page,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


@router.patch("/tasks/{id}/complete", response_model=TaskResponse)
def complete_task(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.complete_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{id}/assign", response_model=TaskResponse)
def assign_task(id: str, body: TaskAssignUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_task(store, id, body.assignee_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task or User not found")
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, page=page, page_size=page_size)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    current_user = core.get_current_user(store)
    return core.get_notifications(
        store, user_id=current_user["id"], is_read=is_read, page=page, page_size=page_size
    )


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    current_user = core.get_current_user(store)
    count = core.get_notification_count(store, current_user["id"])
    return {"unread_count": count}


@router.patch("/notifications/{id}/read", response_model=NotificationResponse)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=NotificationReadAllResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    current_user = core.get_current_user(store)
    count = core.mark_all_notifications_read(store, current_user["id"])
    return {"updated_count": count}


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    current_user = core.get_current_user(store)
    return core.get_chats(
        store, user_id=current_user["id"], is_archived=is_archived, page=page, page_size=page_size
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    current_user = core.get_current_user(store)
    result = core.create_chat(store, body, current_user["id"])
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{id}", response_model=ChatWithMessagesResponse)
def get_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{id}", status_code=204)
def delete_chat(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{id}/archive", response_model=ChatResponse)
def toggle_chat_archive(id: str, body: ChatArchiveUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_chat_archive(store, id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{id}/messages", response_model=ChatMessagePairResponse, status_code=201)
def send_chat_message(id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_chat_message(store, id, body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store, search=search, category=category, page=page, page_size=page_size
    )


@router.get("/marketplace/items/{id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result