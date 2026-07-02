from typing import Any, Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ProjectCreateRequest,
    ProjectResponse,
    ProjectListResponse,
    ClientListResponse,
    UserResponse,
    ArchiveSuccessResponse,
)
from src.services import core

router = APIRouter()


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    filter: Literal["all", "created_by_me", "assigned_to_me"] = Query(default="all"),
    sort_by: Literal["name", "created_at", "client_name"] = Query(default="created_at"),
    order: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        filter_type=filter,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_project(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "client_not_found":
            raise HTTPException(status_code=404, detail="Client not found")
        if result["error"] == "users_not_found":
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Some assigned users not found",
                    "invalid_user_ids": result["invalid_user_ids"]
                }
            )
    return result


@router.get("/clients", response_model=ClientListResponse)
def list_clients(
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_clients(store, search=search, page=page, page_size=page_size)


@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_current_user(store)


@router.post("/projects/{project_id}/archive", response_model=ArchiveSuccessResponse)
def archive_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.archive_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "already_archived":
            raise HTTPException(status_code=422, detail="Project is already archived")
    return result


@router.get("/health")
def health_check(
    store: dict[str, Any] = Depends(get_store),
):
    return {"status": "healthy"}