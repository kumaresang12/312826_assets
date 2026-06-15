"""API route handlers."""
from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    AgentCreate, AgentUpdate, AgentResponse, AgentMetricsResponse,
    PipelineCreate, PipelineUpdate, PipelineResponse,
    ExecutePipelineRequest, ExecutionResponse, ExecutionDetailResponse, ExecutionLogEntry,
    DataSourceCreate, DataSourceUpdate, DataSourceResponse, ConnectionTestResponse, SyncResponse,
    AnalysisCreate, AnalysisUpdate, AnalysisResponse, AnalysisDetailResponse,
    InsightResponse, InsightDetailResponse, InsightStatusUpdate,
    WorkflowCreate, WorkflowUpdate, WorkflowResponse, WorkflowDetailResponse,
    ExecuteWorkflowRequest, WorkflowExecutionResponse,
    ModelCreate, ModelUpdate, ModelResponse, ModelDetailResponse, TrainModelRequest,
    DashboardSummaryResponse, AgentActivityResponse, SystemHealthResponse,
    EventResponse, SettingsResponse, SettingsUpdate,
    PaginatedAgents, PaginatedPipelines, PaginatedExecutions, PaginatedExecutionLogs,
    PaginatedDataSources, PaginatedAnalyses, PaginatedInsights, PaginatedWorkflows,
    PaginatedEvents, PaginatedModels,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "version": "1.0.0"
    }


# Agent Routes
@router.get("/agents", response_model=PaginatedAgents)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=200),
    agent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all agents."""
    return core.list_agents(store, search, agent_type, status, sort_by, order, page, page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new agent."""
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get agent by ID."""
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update an agent."""
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete an agent."""
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.get("/agents/{agent_id}/metrics", response_model=AgentMetricsResponse)
def get_agent_metrics(
    agent_id: str,
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    """Get agent performance metrics."""
    result = core.get_agent_metrics(store, agent_id, time_range)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


# Pipeline Routes
@router.get("/pipelines", response_model=PaginatedPipelines)
def list_pipelines(
    search: Optional[str] = Query(default=None, max_length=200),
    status: Optional[str] = Query(default=None),
    trigger_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all pipelines."""
    return core.list_pipelines(store, search, status, trigger_type, sort_by, order, page, page_size)


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(body: PipelineCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new pipeline."""
    return core.create_pipeline(store, body)


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get pipeline by ID."""
    result = core.get_pipeline(store, pipeline_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(pipeline_id: str, body: PipelineUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update a pipeline."""
    result = core.update_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a pipeline."""
    if not core.delete_pipeline(store, pipeline_id):
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/execute", response_model=ExecutionResponse, status_code=201)
def execute_pipeline(
    pipeline_id: str,
    body: Optional[ExecutePipelineRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    """Execute a pipeline."""
    result = core.execute_pipeline(store, pipeline_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Execution Routes
@router.get("/executions", response_model=PaginatedExecutions)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    started_after: Optional[datetime] = Query(default=None),
    started_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all executions."""
    return core.list_executions(
        store, pipeline_id, status, priority, started_after, started_before,
        sort_by, order, page, page_size
    )


@router.get("/executions/{execution_id}", response_model=ExecutionDetailResponse)
def get_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get execution by ID."""
    result = core.get_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    """Cancel a running execution."""
    result = core.cancel_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/executions/{execution_id}/logs", response_model=PaginatedExecutionLogs)
def get_execution_logs(
    execution_id: str,
    level: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=500),
    store: dict[str, Any] = Depends(get_store),
):
    """Get execution logs."""
    result = core.get_execution_logs(store, execution_id, level, agent_id, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


# Data Source Routes
@router.get("/data-sources", response_model=PaginatedDataSources)
def list_data_sources(
    search: Optional[str] = Query(default=None, max_length=200),
    source_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all data sources."""
    return core.list_data_sources(store, search, source_type, status, sort_by, order, page, page_size)


@router.post("/data-sources", response_model=DataSourceResponse, status_code=201)
def create_data_source(body: DataSourceCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new data source."""
    return core.create_data_source(store, body)


@router.get("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def get_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get data source by ID."""
    result = core.get_data_source(store, data_source_id)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.put("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def update_data_source(data_source_id: str, body: DataSourceUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update a data source."""
    result = core.update_data_source(store, data_source_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.delete("/data-sources/{data_source_id}", status_code=204)
def delete_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a data source."""
    result = core.delete_data_source(store, data_source_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/data-sources/{data_source_id}/test", response_model=ConnectionTestResponse)
def test_data_source_connection(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    """Test data source connection."""
    result = core.test_data_source_connection(store, data_source_id)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.post("/data-sources/{data_source_id}/sync", response_model=SyncResponse)
def sync_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    """Trigger data source sync."""
    result = core.sync_data_source(store, data_source_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Analysis Routes
@router.get("/analyses", response_model=PaginatedAnalyses)
def list_analyses(
    search: Optional[str] = Query(default=None, max_length=200),
    analysis_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    data_source_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all analyses."""
    return core.list_analyses(store, search, analysis_type, status, data_source_id, sort_by, order, page, page_size)


@router.post("/analyses", response_model=AnalysisResponse, status_code=201)
def create_analysis(body: AnalysisCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new analysis."""
    result = core.create_analysis(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/analyses/{analysis_id}", response_model=AnalysisDetailResponse)
def get_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get analysis by ID."""
    result = core.get_analysis_detail(store, analysis_id)
    if not result:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return result


@router.put("/analyses/{analysis_id}", response_model=AnalysisResponse)
def update_analysis(analysis_id: str, body: AnalysisUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update an analysis."""
    result = core.update_analysis(store, analysis_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return result


@router.delete("/analyses/{analysis_id}", status_code=204)
def delete_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete an analysis."""
    if not core.delete_analysis(store, analysis_id):
        raise HTTPException(status_code=404, detail="Analysis not found")
    return None


@router.post("/analyses/{analysis_id}/run", response_model=AnalysisResponse)
def run_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    """Run an analysis."""
    result = core.run_analysis(store, analysis_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Analysis not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Insight Routes
@router.get("/insights", response_model=PaginatedInsights)
def list_insights(
    search: Optional[str] = Query(default=None, max_length=200),
    analysis_id: Optional[str] = Query(default=None),
    insight_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all insights."""
    return core.list_insights(store, search, analysis_id, insight_type, severity, status, sort_by, order, page, page_size)


@router.get("/insights/{insight_id}", response_model=InsightDetailResponse)
def get_insight(insight_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get insight by ID."""
    result = core.get_insight_detail(store, insight_id)
    if not result:
        raise HTTPException(status_code=404, detail="Insight not found")
    return result


@router.patch("/insights/{insight_id}", response_model=InsightResponse)
def update_insight_status(insight_id: str, body: InsightStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update insight status."""
    result = core.update_insight_status(store, insight_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Insight not found")
    return result


# Workflow Routes
@router.get("/workflows", response_model=PaginatedWorkflows)
def list_workflows(
    search: Optional[str] = Query(default=None, max_length=200),
    status: Optional[str] = Query(default=None),
    workflow_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all workflows."""
    return core.list_workflows(store, search, status, workflow_type, sort_by, order, page, page_size)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(body: WorkflowCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new workflow."""
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowDetailResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get workflow by ID."""
    result = core.get_workflow_detail(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(workflow_id: str, body: WorkflowUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update a workflow."""
    result = core.update_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a workflow."""
    if not core.delete_workflow(store, workflow_id):
        raise HTTPException(status_code=404, detail="Workflow not found")
    return None


@router.post("/workflows/{workflow_id}/execute", response_model=WorkflowExecutionResponse, status_code=201)
def execute_workflow(
    workflow_id: str,
    body: Optional[ExecuteWorkflowRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    """Execute a workflow."""
    result = core.execute_workflow(store, workflow_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard summary metrics."""
    return core.get_dashboard_summary(store, time_range)


@router.get("/dashboard/agent-activity", response_model=AgentActivityResponse)
def get_agent_activity(
    time_range: str = Query(default="24h"),
    agent_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    """Get agent activity timeline."""
    return core.get_agent_activity(store, time_range, agent_type)


@router.get("/dashboard/system-health", response_model=SystemHealthResponse)
def get_system_health(store: dict[str, Any] = Depends(get_store)):
    """Get system health metrics."""
    return core.get_system_health(store)


# Event Routes
@router.get("/events", response_model=PaginatedEvents)
def list_events(
    event_type: Optional[str] = Query(default=None),
    source_type: Optional[str] = Query(default=None),
    source_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    since: Optional[datetime] = Query(default=None),
    until: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List system events."""
    return core.list_events(store, event_type, source_type, source_id, severity, since, until, page, page_size)


# Model Routes
@router.get("/models", response_model=PaginatedModels)
def list_models(
    search: Optional[str] = Query(default=None, max_length=200),
    model_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List ML models."""
    return core.list_models(store, search, model_type, status, sort_by, order, page, page_size)


@router.post("/models", response_model=ModelResponse, status_code=201)
def create_model(body: ModelCreate, store: dict[str, Any] = Depends(get_store)):
    """Create a new model."""
    return core.create_model(store, body)


@router.get("/models/{model_id}", response_model=ModelDetailResponse)
def get_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get model by ID."""
    result = core.get_model_detail(store, model_id)
    if not result:
        raise HTTPException(status_code=404, detail="Model not found")
    return result


@router.put("/models/{model_id}", response_model=ModelResponse)
def update_model(model_id: str, body: ModelUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update a model."""
    result = core.update_model(store, model_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Model not found")
    return result


@router.delete("/models/{model_id}", status_code=204)
def delete_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a model."""
    result = core.delete_model(store, model_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Model not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/models/{model_id}/train", response_model=ModelResponse)
def train_model(model_id: str, body: TrainModelRequest, store: dict[str, Any] = Depends(get_store)):
    """Train a model."""
    result = core.train_model(store, model_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Model not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/models/{model_id}/deploy", response_model=ModelResponse)
def deploy_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    """Deploy a model."""
    result = core.deploy_model(store, model_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Model not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Settings Routes
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    """Get system settings."""
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    """Update system settings."""
    return core.update_settings(store, body)