from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
import csv
import io

from src.database import get_store
from src.services import core
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest, ClientResponse, ClientDetailResponse, ClientListResponse,
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectDetailResponse, ProjectListResponse,
    StepCreateRequest, StepUpdateRequest, StepResponse, StepDetailResponse, StepListResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskCompleteRequest, TaskResponse, TaskDetailResponse,
    TaskListResponse, TaskGroupedResponse, TaskHistoryListResponse,
    UserResponse, UserListResponse,
    MarketplaceItemResponse, MarketplaceListResponse,
    FavoriteCreateRequest, FavoriteResponse, FavoriteListResponse,
    ChatCreateRequest, ChatUpdateRequest, ChatResponse, ChatDetailResponse, ChatListResponse,
    MessageCreateRequest, MessageResponse,
    DashboardStatsResponse, ActivityListResponse,
)

router = APIRouter()


# ========== TASKS ==========
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    assignee_id: Optional[str] = Query(default=None),
    priority: List[str] = Query(default=[]),
    due_date_from: Optional[str] = Query(default=None),
    due_date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    view: str = Query(default="flat"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store, search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        task_types=task_type or None,
        assignee_id=assignee_id,
        priorities=priority or None,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.get("/tasks/grouped", response_model=TaskGroupedResponse)
def get_tasks_grouped(
    search: Optional[str] = Query(default=None),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    task_type: List[str] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks_grouped(
        store, search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        statuses=status or None,
        task_types=task_type or None,
        page=page, page_size=page_size
    )


@router.get("/tasks/export")
def export_tasks(
    format: str = Query(default="csv"),
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    tasks = core.export_tasks(
        store, search=search,
        client_id=client_id,
        project_id=project_id,
        status=status
    )
    
    if format == "json":
        return tasks
    
    # CSV format
    output = io.StringIO()
    if tasks:
        fieldnames = list(tasks[0].keys())
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for task in tasks:
            row = {}
            for k, v in task.items():
                if v is None:
                    row[k] = ""
                elif isinstance(v, (list, dict)):
                    row[k] = str(v)
                else:
                    row[k] = str(v)
            writer.writerow(row)
    
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks.csv"}
    )


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: str,
    body: Optional[TaskCompleteRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.complete_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "already_completed":
        raise HTTPException(status_code=422, detail="Task is already completed")
    return result


@router.patch("/tasks/{task_id}/reopen", response_model=TaskResponse)
def reopen_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.reopen_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "not_completed":
        raise HTTPException(status_code=422, detail="Task is not completed")
    return result


@router.get("/tasks/{task_id}/history", response_model=TaskHistoryListResponse)
def get_task_history(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task_history(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# ========== CLIENTS ==========
@router.get("/clients", response_model=ClientListResponse)
def get_clients(
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.post("/clients", response_model=ClientResponse, status_code=201)
def create_client(body: ClientCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_client(store, body)


@router.get("/clients/{client_id}", response_model=ClientDetailResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.put("/clients/{client_id}", response_model=ClientResponse)
def update_client(client_id: str, body: ClientUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_client(store, client_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_client(store, client_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    if result == "has_projects":
        raise HTTPException(status_code=422, detail="Client has active projects")
    return None


# ========== PROJECTS ==========
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store, search=search, client_id=client_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/projects/{project_id}/steps", response_model=StepListResponse)
def get_project_steps(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project_steps(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/projects/{project_id}/steps", response_model=StepResponse, status_code=201)
def create_step(project_id: str, body: StepCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_step(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


# ========== STEPS ==========
@router.get("/steps/{step_id}", response_model=StepDetailResponse)
def get_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_step(store, step_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.put("/steps/{step_id}", response_model=StepResponse)
def update_step(step_id: str, body: StepUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_step(store, step_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Step not found")
    return result


@router.delete("/steps/{step_id}", status_code=204)
def delete_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_step(store, step_id)
    if not success:
        raise HTTPException(status_code=404, detail="Step not found")
    return None


# ========== USERS ==========
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search=search, role=role, page=page, page_size=page_size)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# ========== MARKETPLACE ==========
@router.get("/marketplace", response_model=MarketplaceListResponse)
def get_marketplace_items(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(store, search=search, category=category, page=page, page_size=page_size)


@router.get("/marketplace/{item_id}", response_model=MarketplaceItemResponse)
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


# ========== FAVORITES ==========
@router.get("/favorites", response_model=FavoriteListResponse)
def get_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Favorite already exists")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# ========== CHATS ==========
@router.get("/chats", response_model=ChatListResponse)
def get_chats(
    search: Optional[str] = Query(default=None),
    archived: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_chats(store, search=search, archived=archived, page=page, page_size=page_size)


@router.post("/chats", response_model=ChatResponse, status_code=201)
def create_chat(body: ChatCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_chat(store, body)


@router.get("/chats/{chat_id}", response_model=ChatDetailResponse)
def get_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_chat(store, chat_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.put("/chats/{chat_id}", response_model=ChatResponse)
def update_chat(chat_id: str, body: ChatUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_chat(store, chat_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_chat(store, chat_id)
    if not success:
        raise HTTPException(status_code=404, detail="Chat not found")
    return None


@router.post("/chats/{chat_id}/messages", response_model=MessageResponse, status_code=201)
def send_message(chat_id: str, body: MessageCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.send_message(store, chat_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


@router.patch("/chats/{chat_id}/archive", response_model=ChatResponse)
def archive_chat(chat_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.archive_chat(store, chat_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Chat not found")
    return result


# ========== DASHBOARD ==========
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)