from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreate, ClientUpdate, ClientResponse, ClientListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ProjectFavoriteRequest, ProjectArchiveRequest,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse, TaskAssignRequest,
    TaskGroupedResponse,
    UserResponse, UserListResponse,
    NotificationResponse, NotificationListResponse, NotificationCountResponse, NotificationReadAllResponse,
    ChatCreate, ChatResponse, ChatListResponse, ChatDetailResponse,
    ChatArchiveRequest, ChatMessageCreate, ChatMessagePairResponse,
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
    client = store["clients"].get(body.client_id)
    if not client:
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
    if body.client_id:
        client = store["clients"].get(body.client_id)
        if not client:
            raise HTTPException(status_code=404, detail="Client not found")
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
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


# Task endpoints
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
    view: str = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        assignee_id=assignee_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    project = store["projects"].get(body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.assignee_id:
        user = store["users"].get(body.assignee_id)
        if not user:
            raise HTTPException(status_code=404, detail="Assignee not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.assignee_id:
        user = store["users"].get(body.assignee_id)
        if not user:
            raise HTTPException(status_code=404, detail="Assignee not found")
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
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
    user = store["users"].get(body.assignee_id)
    if not user:
        raise HTTPException(status_code=404, detail="Assignee not found")
    result = core.assign_task(store, task_id, body.assignee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None, max_length=100),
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


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    current_user = core.get_current_user(store)
    return core.get_notifications(store, user_id=current_user["id"], is_read=is_read, page=page, page_size=page_size)


@router.get("/notifications/count", response_model=NotificationCountResponse)
def get_notification_count(store: dict[str, Any] = Depends(get_store)):
    current_user = core.get_current_user(store)
    count = core.get_notification_count(store, user_id=current_user["id"])
    return {"unread_count": count}


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=NotificationReadAllResponse)
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    current_user = core.get_current_user(store)
    count = core.mark_all_notifications_read(store, user_id=current_user["id"])
    return {"updated_count": count}


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: Optional[bool] = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    current_user = core.get_current_user(store)
    return core.get_chats(store, user_id=current_user["id"], is_archived=is_archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    current_user = core.get_current_user(store)
    return core.create_chat(store, user_id=current_user["id"], data=body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return Response(status_code=204)


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def toggle_chat_archive(chat_id: str, body: ChatArchiveRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.toggle_chat_archive(store, chat_id, body.is_archived)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=ChatMessagePairResponse, status_code=201)
def send_chat_message(chat_id: str, body: ChatMessageCreate, store: dict[str, Any] = Depends(get_store)):
    chat = store["chats"].get(chat_id)
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
    return core.send_chat_message(store, chat_id, body.content)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Marketplace endpoints
@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(store, search=search, category=category, page=page, page_size=page_size)


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result