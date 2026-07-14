from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from ..services import core
from ..services.seed import _seed
from .. import schemas

router = APIRouter(prefix="/api/v1")

_seed()

USER_ID = core.CURRENT_USER_ID
TENANT_ID = core.CURRENT_TENANT_ID

@router.get("/health", response_model=schemas.HealthResponse)
def health_check():
    return {"status": "healthy"}

# WORKLIST
@router.get("/worklist", response_model=schemas.WorklistPaginatedResponse)
def get_worklist(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: Optional[str] = Query(None, max_length=255),
    status: Optional[schemas.TaskStatus] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
):
    return core.get_worklist(USER_ID, search, status.value if status else None, client_id, project_id, sort_by, order, page, page_size)

@router.patch("/worklist/{task_id}/status", response_model=schemas.TaskStatusUpdateResponse)
def update_task_status(task_id: str, req: schemas.TaskStatusUpdateRequest):
    result = core.update_task_status(task_id, req.status.value, USER_ID)
    if not result:
        raise HTTPException(404, "Task not found")
    return result

@router.get("/worklist/export")
def export_worklist(
    search: Optional[str] = None,
    status: Optional[schemas.TaskStatus] = None,
    format: str = Query("csv"),
):
    data = core.export_worklist(USER_ID, search, status.value if status else None)
    if format == "json":
        return data
    # CSV format
    import csv
    import io
    from fastapi.responses import StreamingResponse
    output = io.StringIO()
    if data:
        writer = csv.DictWriter(output, fieldnames=["id", "client", "project", "step", "task", "status"])
        writer.writeheader()
        for item in data:
            writer.writerow({"id": item["id"], "client": item["client"]["name"], "project": item["project"]["name"], "step": item["step"]["name"], "task": item["task"]["name"], "status": item["status"]})
    output.seek(0)
    return StreamingResponse(io.BytesIO(output.getvalue().encode()), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=worklist.csv"})

# CLIENTS
@router.get("/clients", response_model=schemas.ClientPaginatedResponse)
def get_clients(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    sort_by: str = Query("name"),
    order: str = Query("asc"),
):
    return core.get_clients(TENANT_ID, search, sort_by, order, page, page_size)

@router.post("/clients", response_model=schemas.ClientResponse, status_code=201)
def create_client(req: schemas.ClientCreateRequest):
    return core.create_client(TENANT_ID, req.name)

@router.get("/clients/{client_id}", response_model=schemas.ClientResponse)
def get_client(client_id: str):
    result = core.get_client(client_id, TENANT_ID)
    if not result:
        raise HTTPException(404, "Client not found")
    return result

@router.put("/clients/{client_id}", response_model=schemas.ClientResponse)
def update_client(client_id: str, req: schemas.ClientUpdateRequest):
    result = core.update_client(client_id, TENANT_ID, req.name)
    if not result:
        raise HTTPException(404, "Client not found")
    return result

@router.delete("/clients/{client_id}", status_code=204)
def delete_client(client_id: str):
    if not core.delete_client(client_id, TENANT_ID):
        raise HTTPException(404, "Client not found")

# PROJECTS
@router.get("/projects", response_model=schemas.ProjectPaginatedResponse)
def get_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[schemas.ProjectStatus] = None,
    sort_by: str = Query("updated_at"),
    order: str = Query("desc"),
):
    return core.get_projects(TENANT_ID, USER_ID, search, client_id, status.value if status else None, sort_by, order, page, page_size)

@router.post("/projects", response_model=schemas.ProjectResponse, status_code=201)
def create_project(req: schemas.ProjectCreateRequest):
    result = core.create_project(req.client_id, req.name, req.description)
    if not result:
        raise HTTPException(404, "Client not found")
    return result

@router.get("/projects/{project_id}", response_model=schemas.ProjectDetailResponse)
def get_project(project_id: str):
    result = core.get_project(project_id, USER_ID)
    if not result:
        raise HTTPException(404, "Project not found")
    return result

@router.put("/projects/{project_id}", response_model=schemas.ProjectResponse)
def update_project(project_id: str, req: schemas.ProjectUpdateRequest):
    result = core.update_project(project_id, req.name, req.description, req.status.value if req.status else None)
    if not result:
        raise HTTPException(404, "Project not found")
    return result

@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    if not core.delete_project(project_id):
        raise HTTPException(404, "Project not found")

@router.post("/projects/{project_id}/favorite", response_model=schemas.FavoriteResponse, status_code=201)
def add_to_favorites(project_id: str):
    result = core.add_to_favorites(USER_ID, project_id)
    if not result:
        raise HTTPException(422, "Already favorited or project not found")
    return result

@router.delete("/projects/{project_id}/favorite", status_code=204)
def remove_from_favorites(project_id: str):
    if not core.remove_from_favorites(USER_ID, project_id):
        raise HTTPException(404, "Favorite not found")

# TASKS
@router.get("/tasks", response_model=schemas.TaskPaginatedResponse)
def get_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    step_id: Optional[str] = None,
    project_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[schemas.TaskStatus] = None,
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
):
    return core.get_tasks(step_id, project_id, assignee_id, status.value if status else None, sort_by, order, page, page_size)

@router.post("/tasks", response_model=schemas.TaskResponse, status_code=201)
def create_task(req: schemas.TaskCreateRequest):
    result = core.create_task(req.step_id, req.name, req.assignee_id, req.due_date)
    if not result:
        raise HTTPException(404, "Step not found")
    return result

@router.get("/tasks/{task_id}", response_model=schemas.TaskResponse)
def get_task(task_id: str):
    result = core.get_task(task_id)
    if not result:
        raise HTTPException(404, "Task not found")
    return result

@router.put("/tasks/{task_id}", response_model=schemas.TaskResponse)
def update_task(task_id: str, req: schemas.TaskUpdateRequest):
    result = core.update_task(task_id, req.name, req.assignee_id, req.status.value if req.status else None, req.due_date)
    if not result:
        raise HTTPException(404, "Task not found")
    return result

@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    if not core.delete_task(task_id):
        raise HTTPException(404, "Task not found")

# CHATS
@router.get("/chats", response_model=schemas.ChatPaginatedResponse)
def get_chats(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    is_archived: Optional[bool] = None,
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = Query("last_message_at"),
    order: str = Query("desc"),
):
    return core.get_chats(USER_ID, is_archived, project_id, search, sort_by, order, page, page_size)

@router.post("/chats", response_model=schemas.ChatResponse, status_code=201)
def create_chat(req: schemas.ChatCreateRequest):
    return core.create_chat(USER_ID, req.title, req.project_id)

@router.get("/chats/recent", response_model=schemas.RecentChatsResponse)
def get_recent_chats(limit: int = Query(5, ge=1, le=10)):
    return {"data": core.get_recent_chats(USER_ID, limit)}

@router.get("/chats/{chat_id}", response_model=schemas.ChatDetailResponse)
def get_chat(chat_id: str):
    result = core.get_chat(chat_id, USER_ID)
    if not result:
        raise HTTPException(404, "Chat not found")
    return result

@router.put("/chats/{chat_id}", response_model=schemas.ChatResponse)
def update_chat(chat_id: str, req: schemas.ChatUpdateRequest):
    result = core.update_chat(chat_id, USER_ID, req.title, req.is_archived)
    if not result:
        raise HTTPException(404, "Chat not found")
    return result

@router.delete("/chats/{chat_id}", status_code=204)
def delete_chat(chat_id: str):
    if not core.delete_chat(chat_id, USER_ID):
        raise HTTPException(404, "Chat not found")

@router.patch("/chats/{chat_id}/archive", response_model=schemas.ChatResponse)
def archive_chat(chat_id: str, req: schemas.ArchiveChatRequest):
    result = core.archive_chat(chat_id, USER_ID, req.is_archived)
    if not result:
        raise HTTPException(404, "Chat not found")
    return result

@router.get("/chats/{chat_id}/messages", response_model=schemas.MessagePaginatedResponse)
def get_chat_messages(chat_id: str, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=100)):
    result = core.get_chat_messages(chat_id, USER_ID, page, page_size)
    if not result:
        raise HTTPException(404, "Chat not found")
    return result

@router.post("/chats/{chat_id}/messages", response_model=schemas.MessageResponse, status_code=201)
def create_chat_message(chat_id: str, req: schemas.MessageCreateRequest):
    result = core.create_chat_message(chat_id, USER_ID, req.content, req.role.value)
    if not result:
        raise HTTPException(404, "Chat not found")
    return result

# DASHBOARD
@router.get("/dashboard/stats", response_model=schemas.DashboardStatsResponse)
def get_dashboard_stats():
    return core.get_dashboard_stats(USER_ID, TENANT_ID)

@router.get("/dashboard/activity", response_model=schemas.RecentActivityResponse)
def get_recent_activity(limit: int = Query(10, ge=1, le=50)):
    return {"data": core.get_recent_activity(USER_ID, TENANT_ID, limit)}

# FAVORITES
@router.get("/favorites", response_model=schemas.FavoritePaginatedResponse)
def get_favorites(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100)):
    return core.get_favorites(USER_ID, page, page_size)

# MARKETPLACE
@router.get("/marketplace", response_model=schemas.MarketplaceItemPaginatedResponse)
def get_marketplace_items(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    search: Optional[str] = None,
    category: Optional[schemas.MarketplaceCategory] = None,
    sort_by: str = Query("name"),
    order: str = Query("asc"),
):
    return core.get_marketplace_items(search, category.value if category else None, sort_by, order, page, page_size)

@router.get("/marketplace/{item_id}", response_model=schemas.MarketplaceItemDetailResponse)
def get_marketplace_item(item_id: str):
    result = core.get_marketplace_item(item_id)
    if not result:
        raise HTTPException(404, "Item not found")
    return result

# USER
@router.get("/users/me", response_model=schemas.UserResponse)
def get_current_user():
    result = core.get_current_user(USER_ID)
    if not result:
        raise HTTPException(404, "User not found")
    return result

# NAVIGATION
@router.get("/navigation", response_model=schemas.NavigationDataResponse)
def get_navigation_data():
    return core.get_navigation_data(USER_ID)
