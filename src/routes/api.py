from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from src.database import get_store
from src.schemas import (
    TaskListResponse, TaskResponse, TaskStatusUpdate,
    ClientListResponse,
    ProjectListResponse, ProjectResponse, ProjectCreate, ProjectUpdate,
    AgentListResponse, AgentResponse, AgentCreate, AgentUpdate,
    AgentPreviewRequest, AgentPreviewResponse,
    KnowledgeFileResponse, KnowledgeFileListResponse,
    ModelListResponse,
    ChatListResponse, ChatResponse, ChatDetailResponse, ChatCreate,
    ChatMessageCreate, ChatMessageResponse,
    FavoriteListResponse, FavoriteResponse, FavoriteCreate,
    NotificationListResponse, NotificationResponse,
    DashboardStatsResponse,
    ConnectorListResponse,
    UserProfileResponse,
    ArchiveRequest,
)
from src.services import core

router = APIRouter()

# Default user ID for demo purposes
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Tasks endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="assigned_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search, client_id=client_id, project_id=project_id,
        task_type=task_type, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size, user_id=DEFAULT_USER_ID
    )


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, body.status, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Clients endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(store: dict[str, Any] = Depends(get_store)):
    return core.get_clients(store)


# Projects endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id, page=page, page_size=page_size)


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
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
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


@router.patch("/projects/{project_id}/archive", response_model=ProjectResponse)
def archive_project(
    project_id: str,
    body: ArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_project(store, project_id, body.archived)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# Agents endpoints
@router.get("/agents", response_model=AgentListResponse)
def get_agents(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(
        store, search=search, category=category, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body, user_id=DEFAULT_USER_ID)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.model_id:
        model = store["models"].get(body.model_id)
        if not model:
            raise HTTPException(status_code=404, detail="Model not found")
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_agent(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.publish_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/agents/{agent_id}/preview", response_model=AgentPreviewResponse)
def preview_agent(
    agent_id: str,
    body: AgentPreviewRequest,
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.preview_agent(store, agent_id, body.message)


# Knowledge endpoints
@router.post("/agents/{agent_id}/knowledge", response_model=KnowledgeFileResponse, status_code=201)
async def upload_agent_knowledge(
    agent_id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    filename = file.filename or "unknown"
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension not in ["pdf", "docx", "csv", "txt"]:
        raise HTTPException(status_code=422, detail="Invalid file type. Allowed: pdf, docx, csv, txt")
    
    content = await file.read()
    return core.upload_agent_knowledge(store, agent_id, filename, extension, len(content))


@router.get("/agents/{agent_id}/knowledge", response_model=KnowledgeFileListResponse)
def get_agent_knowledge(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_agent_knowledge(store, agent_id)


@router.delete("/agents/{agent_id}/knowledge/{file_id}", status_code=204)
def delete_agent_knowledge(
    agent_id: str,
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    agent = store["agents"].get(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    success = core.delete_agent_knowledge(store, agent_id, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="File not found")
    return None


# Models endpoints
@router.get("/models", response_model=ModelListResponse)
def get_models(store: dict[str, Any] = Depends(get_store)):
    return core.get_models(store)


# Chats endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    project_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, project_id=project_id, page=page, page_size=page_size, user_id=DEFAULT_USER_ID)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreate, store: dict[str, Any] = Depends(get_store)):
    if body.project_id:
        project = store["projects"].get(body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    if body.agent_id:
        agent = store["agents"].get(body.agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
    return core.create_chat(store, body, user_id=DEFAULT_USER_ID)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id, user_id=DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=ChatMessageResponse, status_code=201)
def send_chat_message(
    chat_id: str,
    body: ChatMessageCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_chat_message(store, chat_id, body.content, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(
    chat_id: str,
    body: ArchiveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_chat(store, chat_id, body.archived, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, entity_type=entity_type, page=page, page_size=page_size, user_id=DEFAULT_USER_ID)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreate, store: dict[str, Any] = Depends(get_store)):
    collection_map = {"agent": "agents", "project": "projects", "chat": "chats"}
    collection = collection_map.get(body.entity_type)
    if collection and body.entity_id not in store[collection]:
        raise HTTPException(status_code=404, detail=f"{body.entity_type.capitalize()} not found")
    
    result = core.add_favorite(store, body.entity_type, body.entity_id, user_id=DEFAULT_USER_ID)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id, user_id=DEFAULT_USER_ID)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Notifications endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    unread_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, unread_only=unread_only, page=page, page_size=page_size, user_id=DEFAULT_USER_ID)


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all")
def mark_all_notifications_read(store: dict[str, Any] = Depends(get_store)):
    count = core.mark_all_notifications_read(store, user_id=DEFAULT_USER_ID)
    return {"updated_count": count}


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store, user_id=DEFAULT_USER_ID)


# Connectors endpoints
@router.get("/connectors", response_model=ConnectorListResponse)
def get_connectors(store: dict[str, Any] = Depends(get_store)):
    return core.get_connectors(store)


# User endpoints
@router.get("/user/profile", response_model=UserProfileResponse)
def get_user_profile(store: dict[str, Any] = Depends(get_store)):
    result = core.get_user_profile(store, user_id=DEFAULT_USER_ID)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result