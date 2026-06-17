from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskListResponse,
    GroupedTaskListResponse,
    TaskResponse,
    TaskStatusUpdateRequest,
    ClientListResponse,
    ProjectListResponse,
    DashboardStatsResponse,
    RecentActivityResponse,
    MarketplaceItemListResponse,
    MarketplaceItemResponse,
    UserProjectListResponse,
    UserProjectResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteListResponse,
    FavoriteResponse,
    FavoriteCreateRequest,
    ChatListResponse,
    ChatResponse,
    ChatDetailResponse,
    ChatCreateRequest,
    ChatUpdateRequest,
    ChatMessageRequest,
    ChatMessageResponse,
)

router = APIRouter()

# Simulated current user ID for demo purposes
CURRENT_USER_ID = "user-001"


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="assigned_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    view: str = Query(default="flat"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/grouped", response_model=GroupedTaskListResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/export")
def export_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    content, media_type, filename = core.export_tasks(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id or None,
        project_id=project_id or None,
        task_type=task_type or None,
        export_format=format,
    )
    return StreamingResponse(
        content,
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, user_id=CURRENT_USER_ID, task_id=task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(
        store, user_id=CURRENT_USER_ID, task_id=task_id, status=body.status
    )
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, user_id=CURRENT_USER_ID)


@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, user_id=CURRENT_USER_ID, client_id=client_id)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, user_id=CURRENT_USER_ID)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, user_id=CURRENT_USER_ID, limit=limit)


@router.get("/marketplace/items", response_model=MarketplaceItemListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, user_id=CURRENT_USER_ID, item_id=item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.get("/user/projects", response_model=UserProjectListResponse)
def get_user_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_projects(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        client_id=client_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/user/projects", response_model=UserProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, user_id=CURRENT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/user/projects/{project_id}", response_model=UserProjectResponse)
def get_user_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user_project(store, user_id=CURRENT_USER_ID, project_id=project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/user/projects/{project_id}", response_model=UserProjectResponse)
def update_user_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user_project(
        store, user_id=CURRENT_USER_ID, project_id=project_id, data=body
    )
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/user/projects/{project_id}", status_code=204)
def delete_user_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_user_project(store, user_id=CURRENT_USER_ID, project_id=project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    item_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store,
        user_id=CURRENT_USER_ID,
        item_type=item_type,
        page=page,
        page_size=page_size,
    )


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(store, user_id=CURRENT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=422, detail="Item not found or already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, user_id=CURRENT_USER_ID, favorite_id=favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None, max_length=255),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=CURRENT_USER_ID,
        search=search,
        archived=archived,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, user_id=CURRENT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, user_id=CURRENT_USER_ID, chat_id=chat_id)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, user_id=CURRENT_USER_ID, chat_id=chat_id, data=body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_chat(store, user_id=CURRENT_USER_ID, chat_id=chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(
        store,
        user_id=CURRENT_USER_ID,
        chat_id=chat_id,
        content=body.content,
        agent=body.agent,
    )
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result