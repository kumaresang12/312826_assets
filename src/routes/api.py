"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    AgentCreateRequest,
    AgentUpdateRequest,
    AgentResponse,
    AgentListResponse,
    AgentTestRequest,
    AgentTestResponse,
    KnowledgeFileCreateRequest,
    KnowledgeFileResponse,
    KnowledgeFileListResponse,
    MarketplaceAgentResponse,
    MarketplaceListResponse,
    FavoriteCreateRequest,
    FavoriteResponse,
    FavoriteListResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ProjectResponse,
    ProjectListResponse,
    WorklistItemCreateRequest,
    WorklistItemUpdateRequest,
    WorklistItemResponse,
    WorklistItemListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


# Agent Endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    model_type: Optional[str] = Query(default=None),
    template_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all agents with filtering and pagination."""
    return core.get_agents(
        store,
        search=search,
        status=status,
        model_type=model_type,
        template_type=template_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new agent."""
    if body.project_id:
        project = core.get_project(store, body.project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get agent by ID."""
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an agent."""
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.update_agent(store, agent_id, body)


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an agent."""
    success = core.delete_agent(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/publish", response_model=AgentResponse)
def publish_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Publish agent to marketplace."""
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    result = core.publish_agent(store, agent_id)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/agents/{agent_id}/test", response_model=AgentTestResponse)
def test_agent(
    agent_id: str,
    body: AgentTestRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Send test message to agent."""
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    result = core.test_agent(store, agent_id, body.message)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Knowledge File Endpoints
@router.get("/knowledge-files", response_model=KnowledgeFileListResponse)
def list_knowledge_files(
    agent_id: str = Query(...),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List knowledge files for an agent."""
    return core.list_knowledge_files(store, agent_id, page, page_size)


@router.post("/knowledge-files", response_model=KnowledgeFileResponse, status_code=201)
def upload_knowledge_file(
    body: KnowledgeFileCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Upload a knowledge file."""
    agent = core.get_agent(store, body.agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.upload_knowledge_file(store, body)


@router.delete("/knowledge-files/{file_id}", status_code=204)
def delete_knowledge_file(
    file_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a knowledge file."""
    success = core.delete_knowledge_file(store, file_id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge file not found")
    return None


# Marketplace Endpoints
@router.get("/marketplace", response_model=MarketplaceListResponse)
def list_marketplace_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    model_type: Optional[str] = Query(default=None),
    template_type: Optional[str] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List published agents in marketplace."""
    return core.list_marketplace_agents(
        store,
        search=search,
        model_type=model_type,
        template_type=template_type,
        min_price=min_price,
        max_price=max_price,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/marketplace/{agent_id}", response_model=MarketplaceAgentResponse)
def get_marketplace_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get marketplace agent details."""
    result = core.get_marketplace_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found in marketplace")
    return result


# Favorite Endpoints
@router.get("/favorites", response_model=FavoriteListResponse)
def list_favorites(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List favorite agents."""
    return core.list_favorites(store, page, page_size)


@router.post("/favorites", response_model=FavoriteResponse, status_code=201)
def add_favorite(
    body: FavoriteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Add agent to favorites."""
    result = core.add_favorite(store, body.agent_id)
    if "error" in result:
        if result["error"] == "Agent not found":
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/favorites/{favorite_id}", status_code=204)
def remove_favorite(
    favorite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove agent from favorites."""
    success = core.remove_favorite(store, favorite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Favorite not found")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all projects."""
    return core.get_projects(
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
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get project by ID."""
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a project."""
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.update_project(store, project_id, body)


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a project."""
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Worklist Item Endpoints
@router.get("/worklist", response_model=WorklistItemListResponse)
def list_worklist_items(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List worklist items (agent tasks)."""
    return core.get_worklist_items(
        store,
        status=status,
        priority=priority,
        agent_id=agent_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/worklist", response_model=WorklistItemResponse, status_code=201)
def create_worklist_item(
    body: WorklistItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new worklist item."""
    agent = core.get_agent(store, body.agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.create_worklist_item(store, body)


@router.get("/worklist/{item_id}", response_model=WorklistItemResponse)
def get_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get worklist item by ID."""
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return item


@router.put("/worklist/{item_id}", response_model=WorklistItemResponse)
def update_worklist_item(
    item_id: str,
    body: WorklistItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a worklist item."""
    item = core.get_worklist_item(store, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return core.update_worklist_item(store, item_id, body)


@router.delete("/worklist/{item_id}", status_code=204)
def delete_worklist_item(
    item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a worklist item."""
    success = core.delete_worklist_item(store, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Worklist item not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)