from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    TaskStatusUpdateRequest,
    FavoriteCreateRequest,
)

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy"}


@router.get("/worklist")
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    step_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    view: str = Query(default="hierarchical"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    client_ids = [client_id] if client_id else None
    project_ids = [project_id] if project_id else None
    step_ids = [step_id] if step_id else None
    statuses = [status] if status else None
    return core.get_worklist(
        store,
        search=search,
        client_ids=client_ids,
        project_ids=project_ids,
        step_ids=step_ids,
        statuses=statuses,
        view=view,
        page=page,
        page_size=page_size,
    )


@router.get("/worklist/summary")
def get_worklist_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_summary(store)


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    client_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.export_worklist(store, format=format, client_id=client_id, status=status)
    if format == "csv":
        return Response(content=result, media_type="text/csv")
    return result


@router.get("/clients")
def get_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search)


@router.get("/clients/{client_id}")
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects")
def get_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(store, search=search, client_id=client_id)


@router.get("/projects/{project_id}")
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/steps")
def get_steps(
    search: Optional[str] = Query(default=None, max_length=255),
    project_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_steps(store, search=search, project_id=project_id)


@router.get("/tasks")
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=255),
    step_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        step_id=step_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/tasks/{task_id}")
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}")
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task_status(store, task_id, body.status)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/tasks/{task_id}/complete")
def complete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.complete_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/filters/options")
def get_filter_options(store: dict[str, Any] = Depends(get_store)):
    return core.get_filter_options(store)


@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-tasks")
def get_recent_tasks(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_tasks(store, limit=limit)


@router.get("/marketplace/items")
def get_marketplace_items(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_marketplace_items(
        store,
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/items/{item_id}")
def get_marketplace_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_item(store, item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Marketplace item not found")
    return result


@router.get("/favorites")
def get_favorites(
    type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_favorites(store, item_type=type)


@router.post("/favorites", status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body.item_type, body.item_id)
    if result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=400, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.remove_favorite(store, favorite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


@router.get("/users/me")
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)