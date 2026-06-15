from datetime import datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    AgentCreate, AgentUpdate, AgentResponse, AgentMetricsResponse,
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineExecuteRequest,
    ExecutionResponse, ExecutionDetailResponse, ExecutionLogEntry,
    DataSourceCreate, DataSourceUpdate, DataSourceResponse, ConnectionTestResponse,
    AnalysisCreate, AnalysisUpdate, AnalysisResponse, AnalysisDetailResponse,
    InsightResponse, InsightDetailResponse, InsightStatusUpdate,
    WorkflowCreate, WorkflowUpdate, WorkflowResponse, WorkflowDetailResponse,
    MessageCreate, MessageResponse, MessageDetailResponse,
    EventResponse, DashboardStatsResponse, ActivityItem, PerformanceMetricsResponse,
    SettingsResponse, SettingsUpdate,
    PaginatedAgentsResponse, PaginatedPipelinesResponse, PaginatedExecutionsResponse,
    PaginatedDataSourcesResponse, PaginatedAnalysesResponse, PaginatedInsightsResponse,
    PaginatedWorkflowsResponse, PaginatedMessagesResponse, PaginatedEventsResponse,
    PaginatedLogsResponse, ActivityResponse
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Agent Endpoints
@router.get("/agents", response_model=PaginatedAgentsResponse)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    agent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    capability: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(store, search=search, agent_type=agent_type, status=status,
                           capability=capability, sort_by=sort_by, order=order,
                           page=page, page_size=page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_agent(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Agent with this name already exists")
    return result


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.get("/agents/{agent_id}/metrics", response_model=AgentMetricsResponse)
def get_agent_metrics(
    agent_id: str,
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.get_agent_metrics(store, agent_id, time_range)


# Pipeline Endpoints
@router.get("/pipelines", response_model=PaginatedPipelinesResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    pipeline_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pipelines(store, search=search, status=status, pipeline_type=pipeline_type,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(body: PipelineCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_pipeline(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    pipeline = core.get_pipeline(store, pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(pipeline_id: str, body: PipelineUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_pipeline(store, pipeline_id):
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/execute", response_model=ExecutionResponse, status_code=201)
def execute_pipeline(
    pipeline_id: str,
    body: Optional[PipelineExecuteRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Execution Endpoints
@router.get("/executions", response_model=PaginatedExecutionsResponse)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    started_after: Optional[datetime] = Query(default=None),
    started_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_executions(store, pipeline_id=pipeline_id, status=status,
                               started_after=started_after, started_before=started_before,
                               sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/executions/{execution_id}", response_model=ExecutionDetailResponse)
def get_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/executions/{execution_id}/logs", response_model=PaginatedLogsResponse)
def get_execution_logs(
    execution_id: str,
    level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=500),
    store: dict[str, Any] = Depends(get_store)
):
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return core.get_execution_logs(store, execution_id, level=level, page=page, page_size=page_size)


# Data Source Endpoints
@router.get("/data-sources", response_model=PaginatedDataSourcesResponse)
def list_data_sources(
    search: Optional[str] = Query(default=None, max_length=255),
    source_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_data_sources(store, search=search, source_type=source_type, status=status,
                                 sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/data-sources", response_model=DataSourceResponse, status_code=201)
def create_data_source(body: DataSourceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_data_source(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Data source with this name already exists")
    return result


@router.get("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def get_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    data_source = core.get_data_source(store, data_source_id)
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    return data_source


@router.put("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def update_data_source(data_source_id: str, body: DataSourceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_data_source(store, data_source_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.delete("/data-sources/{data_source_id}", status_code=204)
def delete_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_data_source(store, data_source_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/data-sources/{data_source_id}/test", response_model=ConnectionTestResponse)
def test_data_source_connection(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    data_source = core.get_data_source(store, data_source_id)
    if not data_source:
        raise HTTPException(status_code=404, detail="Data source not found")
    return core.test_data_source_connection(store, data_source_id)


@router.post("/data-sources/{data_source_id}/sync", response_model=DataSourceResponse)
def sync_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.sync_data_source(store, data_source_id)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Analysis Endpoints
@router.get("/analyses", response_model=PaginatedAnalysesResponse)
def list_analyses(
    search: Optional[str] = Query(default=None, max_length=255),
    analysis_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    data_source_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analyses(store, search=search, analysis_type=analysis_type, status=status,
                             data_source_id=data_source_id, sort_by=sort_by, order=order,
                             page=page, page_size=page_size)


@router.post("/analyses", response_model=AnalysisResponse, status_code=201)
def create_analysis(body: AnalysisCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_analysis(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/analyses/{analysis_id}", response_model=AnalysisDetailResponse)
def get_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    analysis = core.get_analysis_detail(store, analysis_id)
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis


@router.put("/analyses/{analysis_id}", response_model=AnalysisResponse)
def update_analysis(analysis_id: str, body: AnalysisUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_analysis(store, analysis_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return result


@router.delete("/analyses/{analysis_id}", status_code=204)
def delete_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_analysis(store, analysis_id):
        raise HTTPException(status_code=404, detail="Analysis not found")
    return None


@router.post("/analyses/{analysis_id}/run", response_model=AnalysisResponse)
def run_analysis(analysis_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.run_analysis(store, analysis_id)
    if not result:
        raise HTTPException(status_code=404, detail="Analysis not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Insight Endpoints
@router.get("/insights", response_model=PaginatedInsightsResponse)
def list_insights(
    search: Optional[str] = Query(default=None, max_length=255),
    analysis_id: Optional[str] = Query(default=None),
    insight_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_insights(store, search=search, analysis_id=analysis_id, insight_type=insight_type,
                             priority=priority, status=status, sort_by=sort_by, order=order,
                             page=page, page_size=page_size)


@router.get("/insights/{insight_id}", response_model=InsightDetailResponse)
def get_insight(insight_id: str, store: dict[str, Any] = Depends(get_store)):
    insight = core.get_insight(store, insight_id)
    if not insight:
        raise HTTPException(status_code=404, detail="Insight not found")
    return insight


@router.patch("/insights/{insight_id}", response_model=InsightResponse)
def update_insight_status(insight_id: str, body: InsightStatusUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_insight_status(store, insight_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Insight not found")
    return result


# Workflow Endpoints
@router.get("/workflows", response_model=PaginatedWorkflowsResponse)
def list_workflows(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    workflow_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_workflows(store, search=search, status=status, workflow_type=workflow_type,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(body: WorkflowCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowDetailResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    workflow = core.get_workflow(store, workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(workflow_id: str, body: WorkflowUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_workflow(store, workflow_id):
        raise HTTPException(status_code=404, detail="Workflow not found")
    return None


@router.post("/workflows/{workflow_id}/start", response_model=WorkflowResponse)
def start_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.start_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/workflows/{workflow_id}/pause", response_model=WorkflowResponse)
def pause_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.pause_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Message Endpoints
@router.get("/messages", response_model=PaginatedMessagesResponse)
def list_messages(
    agent_id: Optional[str] = Query(default=None),
    correlation_id: Optional[str] = Query(default=None),
    message_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    created_after: Optional[datetime] = Query(default=None),
    created_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_messages(store, agent_id=agent_id, correlation_id=correlation_id,
                             message_type=message_type, status=status,
                             created_after=created_after, created_before=created_before,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/messages", response_model=MessageResponse, status_code=201)
def send_message(body: MessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_message(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/messages/{message_id}", response_model=MessageDetailResponse)
def get_message(message_id: str, store: dict[str, Any] = Depends(get_store)):
    message = core.get_message(store, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    return message


# Event Endpoints
@router.get("/events", response_model=PaginatedEventsResponse)
def list_events(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    created_after: Optional[datetime] = Query(default=None),
    created_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_events(store, entity_type=entity_type, entity_id=entity_id,
                           event_type=event_type, created_after=created_after,
                           created_before=created_before, sort_by=sort_by, order=order,
                           page=page, page_size=page_size)


@router.get("/events/{event_id}", response_model=EventResponse)
def get_event(event_id: str, store: dict[str, Any] = Depends(get_store)):
    event = core.get_event(store, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/activity", response_model=ActivityResponse)
def get_dashboard_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_activity(store, limit=limit)


@router.get("/dashboard/performance", response_model=PerformanceMetricsResponse)
def get_dashboard_performance(
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_performance(store, time_range=time_range)


# Settings Endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)