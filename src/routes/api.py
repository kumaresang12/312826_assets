from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    Project,
    ProjectDetail,
    ProjectListResponse,
    ClientListResponse,
    Client,
    TaskCreateRequest,
    TaskUpdateRequest,
    Task,
    TaskDetail,
    TaskListResponse,
    TaskAssignmentsResponse,
    TaskAssignmentUpdateRequest,
    BulkAssignRequest,
    BulkAssignResponse,
    WorklistResponse,
    WorklistTask,
    WorklistTaskDetail,
    TaskCompletionRequest,
    GroupedWorklistResponse,
    WorklistFilterOptions,
    User,
    TeamMemberListResponse,
    DashboardResponse,
    MarketplaceListResponse,
    MarketplaceItemDetail,
    FavoriteListResponse,
    Favorite,
    FavoriteCreateRequest,
    ChatListResponse,
    Chat,
    ChatDetail,
    ChatCreateRequest,
    ChatUpdateRequest,
    ChatMessageRequest,
    ChatMessageResponse,
    RecentChatsResponse,
    SidebarDataResponse,
)

router = APIRouter()

# Default user ID for simulated authentication
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Worklist endpoints
@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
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
    return core.get_worklist(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/grouped", response_model=GroupedWorklistResponse)
def get_worklist_grouped(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    clients_per_page: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_grouped(
        store,
        user_id=DEFAULT_USER_ID,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        task_types=task_type or None,
        clients_per_page=clients_per_page,
    )


@router.patch("/worklist/tasks/{task_id}/complete", response_model=WorklistTask)
def toggle_task_completion(
    task_id: str,
    body: TaskCompletionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.toggle_task_completion(
        store, user_id=DEFAULT_USER_ID, task_id=task_id, completed=body.completed
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found or not assigned")
    return result


@router.get("/worklist/tasks/{task_id}", response_model=WorklistTaskDetail)
def get_worklist_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_worklist_task(store, user_id=DEFAULT_USER_ID, task_id=task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found or not assigned")
    return result


@router.get("/worklist/filters", response_model=WorklistFilterOptions)
def get_worklist_filter_options(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_worklist_filter_options(store, user_id=DEFAULT_USER_ID)


# Client endpoints
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=Client)
def get_client(
    client_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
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
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=Project, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body, owner_id=DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetail)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=Project)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        project_id=project_id,
        step_id=step_id,
        assignee_id=assignee_id,
        task_type=task_type,
        status=status,
        priority=priority,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=Task, status_code=201)
def create_task(
    body: TaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_task(store, body, created_by=DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="Project or step not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskDetail)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=Task)
def update_task(
    task_id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/assign", response_model=BulkAssignResponse)
def bulk_assign_tasks(
    body: BulkAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.bulk_assign_tasks(store, body.task_ids, body.user_ids)


@router.get("/tasks/{task_id}/assignments", response_model=TaskAssignmentsResponse)
def get_task_assignments(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_assignments(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}/assignments", response_model=TaskAssignmentsResponse)
def update_task_assignments(
    task_id: str,
    body: TaskAssignmentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_assignments(store, task_id, body.user_ids)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# User endpoints
@router.get("/users/me", response_model=User)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_current_user(store, DEFAULT_USER_ID)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/users/team", response_model=TeamMemberListResponse)
def get_team_members(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store, project_id=project_id, search=search, page=page, page_size=page_size
    )


# Dashboard
@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard(store, user_id=DEFAULT_USER_ID)


# Marketplace endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="popularity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemDetail)
def get_marketplace_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# Favorites endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    type: Optional[str] = Query(default=None, alias="type"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(
        store, user_id=DEFAULT_USER_ID, item_type=type, page=page, page_size=page_size
    )


@router.post("/favorites", response_model=Favorite, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.add_favorite(
        store, user_id=DEFAULT_USER_ID, item_type=body.item_type, item_id=body.item_id
    )
    if result is None:
        raise HTTPException(status_code=400, detail="Item not found or already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_favorite(store, user_id=DEFAULT_USER_ID, favorite_id=favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Chat endpoints
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    status: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(
        store,
        user_id=DEFAULT_USER_ID,
        status=status,
        project_id=project_id,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/chats", response_model=Chat, status_code=201)
def create_chat(
    body: ChatCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_chat(store, user_id=DEFAULT_USER_ID, data=body)
    if result is None:
        raise HTTPException(status_code=400, detail="Failed to create chat")
    return result


@router.get("/chats/recent", response_model=RecentChatsResponse)
def get_recent_chats(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_chats(store, user_id=DEFAULT_USER_ID, limit=limit)


@router.get("/chats/{chat_id}", response_model=ChatDetail)
def get_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_chat(store, user_id=DEFAULT_USER_ID, chat_id=chat_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}", response_model=Chat)
def update_chat(
    chat_id: str,
    body: ChatUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_chat(store, chat_id=chat_id, data=body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(
    chat_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_chat(store, chat_id=chat_id)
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
        user_id=DEFAULT_USER_ID,
        chat_id=chat_id,
        content=body.content,
        agent=body.agent,
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# Sidebar
@router.get("/sidebar", response_model=SidebarDataResponse)
def get_sidebar_data(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sidebar_data(store, user_id=DEFAULT_USER_ID)