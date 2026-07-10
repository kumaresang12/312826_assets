from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
import io
import csv

from src.database import get_store
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ProjectDetailResponse, ProjectSummaryResponse,
    WorklistResponse, WorklistItemResponse,
    TaskDetailResponse,
    ChatCreateRequest, ChatUpdateRequest, ChatResponse, ChatListResponse,
    ChatDetailResponse, ChatSummaryResponse, MessageCreateRequest, MessagePairResponse,
    UserProfileResponse, UserProfileUpdateRequest,
    DashboardStatsResponse, ActivityItemResponse,
    MarketplaceItemResponse, MarketplaceItemDetailResponse, MarketplaceListResponse,
    MarketplaceInstallRequest, MarketplaceInstallResponse,
)
from src.services import core

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "11111111-1111-1111-1111-111111111111"


# ===== Worklist Endpoints =====

@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=200),
    status: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        status=status,
        client_id=client_id,
        project_id=project_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store),
):
    items = core.export_worklist(store, user_id=DEFAULT_USER_ID)
    
    if format == "json":
        return items
    
    # CSV format
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Task Name", "Status", "Step", "Project", "Client", "Created At", "Completed At"])
    for item in items:
        writer.writerow([
            item["id"],
            item["task_name"],
            item["task_status"],
            item["step_name"],
            item["project_name"],
            item["client_name"],
            item["created_at"],
            item.get("completed_at", ""),
        ])
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=worklist.csv"}
    )


# ===== Task Endpoints =====

@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.post("/tasks/{task_id}/complete", response_model=TaskDetailResponse)
def complete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.complete_task(store, task_id, user_id=DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# ===== Client Endpoints =====

@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(
    body: ClientCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientResponse)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(
    client_id: str,
    body: ClientUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_client(store, client_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# ===== Project Endpoints =====

@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=200),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    is_favorite: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_id=client_id,
        status=status,
        is_favorite=is_favorite,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body, user_id=DEFAULT_USER_ID)
    if result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/projects/recent", response_model=List[ProjectSummaryResponse])
def get_recent_projects(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_projects(store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/projects/{project_id}/favorite", response_model=ProjectResponse)
def toggle_project_favorite(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_project_favorite(store, user_id=DEFAULT_USER_ID, project_id=project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/projects/{project_id}/access")
def record_project_access(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.record_project_access(store, user_id=DEFAULT_USER_ID, project_id=project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"success": True}


# ===== Chat Endpoints =====

@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    is_archived: bool = Query(default=False),
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        is_archived=is_archived,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(
    body: Optional[ChatCreateRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_chat(store, user_id=DEFAULT_USER_ID, data=body)


@router.get("/chats/recent", response_model=List[ChatSummaryResponse])
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_chats(store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id, user_id=DEFAULT_USER_ID, data=body)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.post("/chats/{chat_id}/messages", response_model=MessagePairResponse, status_code=201)
def send_message(
    chat_id: str,
    body: MessageCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_message(store, chat_id, user_id=DEFAULT_USER_ID, content=body.content)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# ===== User Profile Endpoints =====

@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_user_profile(store, user_id=DEFAULT_USER_ID)


@router.put("/user/profile", response_model=UserProfileResponse)
def update_user_profile(
    body: UserProfileUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.update_user_profile(store, user_id=DEFAULT_USER_ID, data=body)


# ===== Dashboard Endpoints =====

@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


@router.get("/dashboard/activity", response_model=List[ActivityItemResponse])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, user_id=DEFAULT_USER_ID, limit=limit)


# ===== Marketplace Endpoints =====

@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=200),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemDetailResponse)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.post("/marketplace/{item_id}/install", response_model=MarketplaceInstallResponse, status_code=201)
def install_marketplace_item(
    item_id: str,
    body: MarketplaceInstallRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.install_marketplace_item(store, item_id, user_id=DEFAULT_USER_ID, project_id=body.project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item or project not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# ===== Favorites Endpoint =====

@router.get("/favorites", response_model=ProjectListResponse)
def get_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, user_id=DEFAULT_USER_ID, page=page, page_size=page_size)