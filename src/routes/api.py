from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ModuleRequest, ModuleResponse, ModuleUpdate, ModuleListResponse,
    PipelineRequest, PipelineResponse, PipelineUpdate, PipelineListResponse,
    TaskRequest, TaskResponse, TaskUpdate, TaskListResponse
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Module Routes
@router.get("/modules", response_model=ModuleListResponse)
def get_modules(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    technology: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        priority=priority,
        technology=technology,
        page=page,
        page_size=page_size
    )

@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_module(store, body)

@router.get("/modules/{id}", response_model=ModuleResponse)
def get_module(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.get_module(store, id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.put("/modules/{id}", response_model=ModuleResponse)
def update_module(
    id: str,
    body: ModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.update_module(store, id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.delete("/modules/{id}", status_code=204)
def delete_module(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_module(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")

# Pipeline Routes
@router.get("/pipelines", response_model=PipelineListResponse)
def get_pipelines(
    status: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pipelines(
        store,
        search=search,
        status=status,
        type=type,
        page=page,
        page_size=page_size
    )

@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_pipeline(store, body)

@router.get("/pipelines/{id}", response_model=PipelineResponse)
def get_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    pipeline = core.get_pipeline(store, id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline

@router.put("/pipelines/{id}", response_model=PipelineResponse)
def update_pipeline(
    id: str,
    body: PipelineRequest,
    store: dict[str, Any] = Depends(get_store)
):
    pipeline = core.update_pipeline(store, id, body)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline

@router.delete("/pipelines/{id}", status_code=204)
def delete_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_pipeline(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Pipeline not found")

# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    status: Optional[str] = Query(None),
    assignee: Optional[str] = Query(None),
    module_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        status=status,
        assignee=assignee,
        module_id=module_id,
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
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")