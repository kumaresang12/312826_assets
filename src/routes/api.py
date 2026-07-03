from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectListResponse,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskListResponse,
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberResponse,
    TeamMemberListResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_projects(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_project(store, project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.get("/projects/{project_id}/tasks", response_model=TaskListResponse)
def list_project_tasks(
    project_id: str,
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.list_project_tasks(
        store,
        project_id=project_id,
        status=status,
        priority=priority,
    )


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    due_before: Optional[date] = Query(default=None),
    due_after: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tasks(
        store,
        search=search,
        project_id=project_id,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        due_before=due_before,
        due_after=due_after,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.assignee_id:
        assignee = core.get_team_member(store, body.assignee_id)
        if not assignee:
            raise HTTPException(status_code=404, detail="Assignee not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    existing_task = store["tasks"].get(task_id)
    if not existing_task:
        raise HTTPException(status_code=404, detail="Task not found")
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    if body.assignee_id:
        assignee = core.get_team_member(store, body.assignee_id)
        if not assignee:
            raise HTTPException(status_code=404, detail="Assignee not found")
    task = core.update_task(store, task_id, body)
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_task(store, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


# Team Member Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_team_members(
        store,
        search=search,
        role=role,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store),
):
    existing = core.get_team_member_by_email(store, body.email)
    if existing:
        raise HTTPException(status_code=422, detail="Email already exists")
    return core.create_team_member(store, body)


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    member = core.get_team_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    existing = store["team_members"].get(member_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Team member not found")
    if body.email and body.email != existing.get("email"):
        duplicate = core.get_team_member_by_email(store, body.email)
        if duplicate:
            raise HTTPException(status_code=422, detail="Email already exists")
    member = core.update_team_member(store, member_id, body)
    return member


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_team_member(store, member_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Team member not found")
    return Response(status_code=204)


# Dashboard Stats Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)