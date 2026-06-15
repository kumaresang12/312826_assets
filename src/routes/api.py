from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    AgentCreate, AgentUpdate, AgentResponse, PaginatedAgentResponse,
    PipelineCreate, PipelineUpdate, PipelineResponse, PaginatedPipelineResponse,
    ExecutionCreate, ExecutionResponse, PaginatedExecutionResponse,
    PaginatedLogEntryResponse,
    DataSourceCreate, DataSourceUpdate, DataSourceResponse, PaginatedDataSourceResponse,
    ConnectionTestResponse,
    InsightUpdate, InsightResponse, PaginatedInsightResponse,
    MessageCreate, MessageResponse, PaginatedMessageResponse,
    WorkflowCreate, WorkflowUpdate, WorkflowResponse, PaginatedWorkflowResponse,
    CustomerSegmentCreate, CustomerSegmentUpdate, CustomerSegmentResponse,
    PaginatedCustomerSegmentResponse, SegmentAnalysisRequest,
    MLModelCreate, MLModelUpdate, MLModelResponse, PaginatedMLModelResponse,
    ModelTrainingRequest,
    PaginatedAuditLogResponse,
    SettingsResponse, SettingsUpdate,
    WebhookCreate, WebhookUpdate, WebhookResponse, PaginatedWebhookResponse,
    WebhookTestResponse,
    DashboardMetricsResponse, AgentPerformanceListResponse, PipelineMetricsListResponse,
    DataQualityMetricsResponse,
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "version": "1.0.0"
    }


# Agent Endpoints
@router.get("/agents", response_model=PaginatedAgentResponse)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    agent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(store, search, agent_type, status, sort_by, order, page, page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_agent(store, agent_id):
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/start", response_model=AgentResponse)
def start_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.start_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "error":
        raise HTTPException(status_code=422, detail="Agent cannot be started in current state")
    return result


@router.post("/agents/{agent_id}/stop", response_model=AgentResponse)
def stop_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.stop_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if result == "error":
        raise HTTPException(status_code=422, detail="Agent cannot be stopped in current state")
    return result


# Pipeline Endpoints
@router.get("/pipelines", response_model=PaginatedPipelineResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    pipeline_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(store, search, status, pipeline_type, sort_by, order, page, page_size)


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(body: PipelineCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_pipeline(store, body)


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_pipeline(store, pipeline_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(pipeline_id: str, body: PipelineUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_pipeline(store, pipeline_id):
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/execute", response_model=ExecutionResponse, status_code=201)
def execute_pipeline(
    pipeline_id: str,
    body: Optional[ExecutionCreate] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_pipeline(store, pipeline_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Pipeline cannot be executed in current state")
    return result


# Execution Endpoints
@router.get("/executions", response_model=PaginatedExecutionResponse)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    started_after: Optional[datetime] = Query(default=None),
    started_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_executions(store, pipeline_id, status, started_after, started_before, sort_by, order, page, page_size)


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
def get_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Execution cannot be cancelled in current state")
    return result


@router.get("/executions/{execution_id}/logs", response_model=PaginatedLogEntryResponse)
def get_execution_logs(
    execution_id: str,
    level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=500),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_execution_logs(store, execution_id, level, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


# Data Source Endpoints
@router.get("/data-sources", response_model=PaginatedDataSourceResponse)
def list_data_sources(
    search: Optional[str] = Query(default=None, max_length=255),
    source_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_data_sources(store, search, source_type, status, sort_by, order, page, page_size)


@router.post("/data-sources", response_model=DataSourceResponse, status_code=201)
def create_data_source(body: DataSourceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_data_source(store, body)


@router.get("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def get_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_data_source(store, data_source_id)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.put("/data-sources/{data_source_id}", response_model=DataSourceResponse)
def update_data_source(data_source_id: str, body: DataSourceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_data_source(store, data_source_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.delete("/data-sources/{data_source_id}", status_code=204)
def delete_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_data_source(store, data_source_id):
        raise HTTPException(status_code=404, detail="Data source not found")
    return None


@router.post("/data-sources/{data_source_id}/test", response_model=ConnectionTestResponse)
def test_data_source_connection(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_data_source_connection(store, data_source_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.post("/data-sources/{data_source_id}/sync", response_model=DataSourceResponse)
def sync_data_source(data_source_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.sync_data_source(store, data_source_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Data source not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Data source cannot be synced in current state")
    return result


# Insight Endpoints
@router.get("/insights", response_model=PaginatedInsightResponse)
def list_insights(
    search: Optional[str] = Query(default=None, max_length=255),
    insight_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    execution_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_insights(store, search, insight_type, severity, status, execution_id, sort_by, order, page, page_size)


@router.get("/insights/{insight_id}", response_model=InsightResponse)
def get_insight(insight_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_insight(store, insight_id)
    if not result:
        raise HTTPException(status_code=404, detail="Insight not found")
    return result


@router.put("/insights/{insight_id}", response_model=InsightResponse)
def update_insight(insight_id: str, body: InsightUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_insight(store, insight_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Insight not found")
    return result


# Message Endpoints
@router.get("/messages", response_model=PaginatedMessageResponse)
def list_messages(
    sender_agent_id: Optional[str] = Query(default=None),
    receiver_agent_id: Optional[str] = Query(default=None),
    message_type: Optional[str] = Query(default=None),
    correlation_id: Optional[str] = Query(default=None),
    created_after: Optional[datetime] = Query(default=None),
    created_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_messages(store, sender_agent_id, receiver_agent_id, message_type, correlation_id, created_after, created_before, sort_by, order, page, page_size)


@router.post("/messages", response_model=MessageResponse, status_code=201)
def send_message(body: MessageCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.send_message(store, body)
    if result == "sender_not_found":
        raise HTTPException(status_code=404, detail="Sender agent not found")
    if result == "receiver_not_found":
        raise HTTPException(status_code=404, detail="Receiver agent not found")
    return result


@router.get("/messages/{message_id}", response_model=MessageResponse)
def get_message(message_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_message(store, message_id)
    if not result:
        raise HTTPException(status_code=404, detail="Message not found")
    return result


# Workflow Endpoints
@router.get("/workflows", response_model=PaginatedWorkflowResponse)
def list_workflows(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    workflow_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workflows(store, search, status, workflow_type, sort_by, order, page, page_size)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(body: WorkflowCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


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


@router.post("/workflows/{workflow_id}/activate", response_model=WorkflowResponse)
def activate_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.activate_workflow(store, workflow_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Workflow cannot be activated in current state")
    return result


@router.post("/workflows/{workflow_id}/pause", response_model=WorkflowResponse)
def pause_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.pause_workflow(store, workflow_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Workflow cannot be paused in current state")
    return result


# Customer Segment Endpoints
@router.get("/customer-analytics/segments", response_model=PaginatedCustomerSegmentResponse)
def list_customer_segments(
    search: Optional[str] = Query(default=None, max_length=255),
    segment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_customer_segments(store, search, segment_type, sort_by, order, page, page_size)


@router.post("/customer-analytics/segments", response_model=CustomerSegmentResponse, status_code=201)
def create_customer_segment(body: CustomerSegmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_customer_segment(store, body)
    if result == "data_source_not_found":
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.get("/customer-analytics/segments/{segment_id}", response_model=CustomerSegmentResponse)
def get_customer_segment(segment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer_segment(store, segment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer segment not found")
    return result


@router.put("/customer-analytics/segments/{segment_id}", response_model=CustomerSegmentResponse)
def update_customer_segment(segment_id: str, body: CustomerSegmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer_segment(store, segment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer segment not found")
    return result


@router.delete("/customer-analytics/segments/{segment_id}", status_code=204)
def delete_customer_segment(segment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_customer_segment(store, segment_id):
        raise HTTPException(status_code=404, detail="Customer segment not found")
    return None


@router.post("/customer-analytics/segments/{segment_id}/analyze", response_model=ExecutionResponse, status_code=201)
def analyze_customer_segment(
    segment_id: str,
    body: Optional[SegmentAnalysisRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.analyze_customer_segment(store, segment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer segment not found")
    return result


# ML Model Endpoints
@router.get("/models", response_model=PaginatedMLModelResponse)
def list_ml_models(
    search: Optional[str] = Query(default=None, max_length=255),
    model_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_ml_models(store, search, model_type, status, sort_by, order, page, page_size)


@router.post("/models", response_model=MLModelResponse, status_code=201)
def create_ml_model(body: MLModelCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_ml_model(store, body)


@router.get("/models/{model_id}", response_model=MLModelResponse)
def get_ml_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_ml_model(store, model_id)
    if not result:
        raise HTTPException(status_code=404, detail="ML model not found")
    return result


@router.put("/models/{model_id}", response_model=MLModelResponse)
def update_ml_model(model_id: str, body: MLModelUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_ml_model(store, model_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="ML model not found")
    return result


@router.delete("/models/{model_id}", status_code=204)
def delete_ml_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_ml_model(store, model_id):
        raise HTTPException(status_code=404, detail="ML model not found")
    return None


@router.post("/models/{model_id}/train", response_model=ExecutionResponse, status_code=201)
def train_ml_model(
    model_id: str,
    body: Optional[ModelTrainingRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.train_ml_model(store, model_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="ML model not found")
    if result == "data_source_not_found":
        raise HTTPException(status_code=404, detail="Data source not found")
    return result


@router.post("/models/{model_id}/deploy", response_model=MLModelResponse)
def deploy_ml_model(model_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.deploy_ml_model(store, model_id)
    if result is None:
        raise HTTPException(status_code=404, detail="ML model not found")
    if result == "invalid":
        raise HTTPException(status_code=422, detail="Model must be in ready state to deploy")
    return result


# Analytics Endpoints
@router.get("/analytics/dashboard", response_model=DashboardMetricsResponse)
def get_dashboard_metrics(
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_metrics(store, time_range)


@router.get("/analytics/agent-performance", response_model=AgentPerformanceListResponse)
def get_agent_performance(
    agent_id: Optional[str] = Query(default=None),
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agent_performance(store, agent_id, time_range)


@router.get("/analytics/pipeline-metrics", response_model=PipelineMetricsListResponse)
def get_pipeline_metrics(
    pipeline_id: Optional[str] = Query(default=None),
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipeline_metrics(store, pipeline_id, time_range)


@router.get("/analytics/data-quality", response_model=DataQualityMetricsResponse)
def get_data_quality_metrics(
    data_source_id: Optional[str] = Query(default=None),
    time_range: str = Query(default="24h"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_data_quality_metrics(store, data_source_id, time_range)


# Audit Log Endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None, max_length=255),
    created_after: Optional[datetime] = Query(default=None),
    created_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(store, entity_type, entity_id, action, user_id, created_after, created_before, sort_by, order, page, page_size)


# Settings Endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdate, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


# Webhook Endpoints
@router.get("/webhooks", response_model=PaginatedWebhookResponse)
def list_webhooks(
    event_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_webhooks(store, event_type, is_active, page, page_size)


@router.post("/webhooks", response_model=WebhookResponse, status_code=201)
def create_webhook(body: WebhookCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_webhook(store, body)


@router.get("/webhooks/{webhook_id}", response_model=WebhookResponse)
def get_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_webhook(store, webhook_id)
    if not result:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return result


@router.put("/webhooks/{webhook_id}", response_model=WebhookResponse)
def update_webhook(webhook_id: str, body: WebhookUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_webhook(store, webhook_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return result


@router.delete("/webhooks/{webhook_id}", status_code=204)
def delete_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_webhook(store, webhook_id):
        raise HTTPException(status_code=404, detail="Webhook not found")
    return None


@router.post("/webhooks/{webhook_id}/test", response_model=WebhookTestResponse)
def test_webhook(webhook_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_webhook(store, webhook_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Webhook not found")
    return result