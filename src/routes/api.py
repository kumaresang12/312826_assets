from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse, ModuleStats,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=1, le=4),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        priority=priority,
        phase=phase,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/stats", response_model=ModuleStats)
def get_module_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_module_stats(store)


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_module(store, module_id)
    if not result:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        module_id=module_id,
        assignee_id=assignee_id,
        status=status,
        task_type=task_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.get_module(store, body.module_id)
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")
    
    if body.assignee_id:
        member = core.get_team_member(store, body.assignee_id)
        if member is None:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    if body.assignee_id:
        member = core.get_team_member(store, body.assignee_id)
        if member is None:
            raise HTTPException(status_code=404, detail="Team member not found")
    
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


# Team Member endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_team_member(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Team member with this email already exists")
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_team_member(store, member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Team member with this email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_team_member(store, member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)