from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from datetime import datetime
import csv
import io

from src.database import get_store
from src.services import core
from src.schemas import (
    TaskDetailResponse, TaskResponse, TaskStatusUpdateRequest,
    ClientListResponse, ClientDetailResponse,
    ProjectListResponse, ProjectDetailResponse, ProjectResponse, ProjectCreateRequest,
    UserProfileResponse,
    WorklistResponse, WorklistFiltersResponse, WorklistExportResponse,
    DashboardStatsResponse, RecentActivityResponse,
    MarketplaceSolutionListResponse, MarketplaceSolutionDetailResponse,
    FavoriteListResponse, FavoriteResponse, FavoriteCreateRequest
)

router = APIRouter()


@router.get("/worklist", response_model=WorklistResponse)
def get_worklist(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: List[str] = Query(default=[]),
    project_id: List[str] = Query(default=[]),
    step_id: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    view: str = Query(default="hierarchical"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_worklist(
        store,
        search=search,
        client_ids=client_id or None,
        project_ids=project_id or None,
        step_ids=step_id or None,
        statuses=status or None,
        view=view,
        page=page,
        page_size=page_size
    )


@router.get("/worklist/filters", response_model=WorklistFiltersResponse)
def get_worklist_filters(store: dict[str, Any] = Depends(get_store)):
    return core.get_worklist_filters(store)


@router.get("/worklist/export")
def export_worklist(
    format: str = Query(default="csv"),
    status: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.export_worklist(store, format=format, statuses=status or None)
    
    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["id", "name", "status", "step_name", "project_name", "client_name", "created_at", "updated_at"])
        for task in result["tasks"]:
            writer.writerow([
                task["id"], task["name"], task["status"], task["step_name"],
                task["project_name"], task["client_name"], task["created_at"], task["updated_at"]
            ])
        csv_content = output.getvalue()
        return Response(content=csv_content, media_type="text/csv",
                       headers={"Content-Disposition": "attachment; filename=worklist_export.csv"})
    
    return WorklistExportResponse(**result)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
def update_task_status(
    task_id: str,
    body: TaskStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task_status(store, task_id, body.status)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_clients(store, search=search, page=page, page_size=page_size)


@router.get("/clients/{client_id}", response_model=ClientDetailResponse)
def get_client(client_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_client(store, client_id)
    if not result:
        raise HTTPException(status_code=404, detail="Client not found")
    return result


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    client_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_projects(store, search=search, client_id=client_id, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    client = store["clients"].get(body.client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/user/profile", response_model=UserProfileResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    return core.get_current_user(store)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit=limit)


@router.get("/marketplace/solutions", response_model=MarketplaceSolutionListResponse)
def list_marketplace_solutions(
    search: Optional[str] = Query(default=None, max_length=255),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_marketplace_solutions(store, search=search, category=category, page=page, page_size=page_size)


@router.get("/marketplace/solutions/{solution_id}", response_model=MarketplaceSolutionDetailResponse)
def get_marketplace_solution(solution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_marketplace_solution(store, solution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Solution not found")
    return result


@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    entity_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_favorites(store, entity_type=entity_type, page=page, page_size=page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(body: FavoriteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.add_favorite(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Entity not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Already favorited")
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(favorite_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return Response(status_code=204)