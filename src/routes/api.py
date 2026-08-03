from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProjectRequest, ProjectResponse, ProjectUpdate,
    TaskRequest, TaskResponse, TaskUpdate,
    TeamMemberRequest, TeamMemberResponse, TeamMemberUpdate
)
from src.services import core

router = APIRouter()

# Project routes
@router.get("/projects")
def get_projects(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, status=status, search=search, page=page, page_size=page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str, 
    body: ProjectRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")

# Task routes
@router.get("/tasks")
def get_tasks(
    project_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store, 
        project_id=project_id, 
        status=status, 
        priority=priority,
        assignee_id=assignee_id, 
        search=search, 
        page=page, 
        page_size=page_size
    )

@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_task(store, body)

@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str, 
    body: TaskRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_task(store, id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_task(store, id):
        raise HTTPException(status_code=404, detail="Task not found")

# Team member routes
@router.get("/team-members")
def get_team_members(
    role: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(store, role=role, search=search, page=page, page_size=page_size)

@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_team_member(store, body)

@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    member = core.get_team_member(store, id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str, 
    body: TeamMemberRequest, 
    store: dict[str, Any] = Depends(get_store)
):
    member = core.update_team_member(store, id, body)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str, 
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_team_member(store, id):
        raise HTTPException(status_code=404, detail="Team member not found")