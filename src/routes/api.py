from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.services import core
from src.schemas import (
    DocumentResponse, DocumentUpdateRequest,
    ExtractionConfigCreateRequest, ExtractionConfigUpdateRequest, ExtractionConfigResponse,
    ValidationRuleCreateRequest, ValidationRuleUpdateRequest, ValidationRuleResponse,
    PipelineCreateRequest, PipelineUpdateRequest, PipelineResponse,
    PipelineExecutionResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse,
    IntegrationCreateRequest, IntegrationUpdateRequest, IntegrationResponse,
    WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowResponse,
    WorkflowRunResponse,
    ExtractionJobResponse, ValidationJobResponse,
    DashboardStatsResponse, ActivityItemResponse,
    PaginatedDocuments, PaginatedExtractionConfigs, PaginatedValidationRules,
    PaginatedPipelines, PaginatedExecutions, PaginatedAgents, PaginatedIntegrations,
    PaginatedWorkflows, PaginatedWorkflowRuns, ActivityListResponse
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Document Endpoints
@router.get("/documents", response_model=PaginatedDocuments)
def list_documents(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_documents(store, search, status, document_type, sort_by, order, page, page_size)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    document_type: Optional[str] = Form(default=None),
    pipeline_config_id: Optional[str] = Form(default=None),
    metadata: Optional[str] = Form(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_document(store, file, document_type, pipeline_config_id, metadata)


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_document(store, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.post("/documents/{document_id}/extract", response_model=ExtractionJobResponse, status_code=201)
def trigger_extraction(
    document_id: str,
    extraction_config_id: Optional[str] = None,
    force_reprocess: bool = False,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.trigger_extraction(store, document_id, extraction_config_id, force_reprocess)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/documents/{document_id}/validate", response_model=ValidationJobResponse, status_code=201)
def trigger_validation(
    document_id: str,
    validation_rule_ids: Optional[List[str]] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.trigger_validation(store, document_id, validation_rule_ids)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Extraction Config Endpoints
@router.get("/extraction-configs", response_model=PaginatedExtractionConfigs)
def list_extraction_configs(
    search: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_extraction_configs(store, search, document_type, is_active, page, page_size)


@router.post("/extraction-configs", response_model=ExtractionConfigResponse, status_code=201)
def create_extraction_config(
    body: ExtractionConfigCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_extraction_config(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/extraction-configs/{config_id}", response_model=ExtractionConfigResponse)
def get_extraction_config(config_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_extraction_config(store, config_id)
    if not result:
        raise HTTPException(status_code=404, detail="Extraction config not found")
    return result


@router.put("/extraction-configs/{config_id}", response_model=ExtractionConfigResponse)
def update_extraction_config(
    config_id: str,
    body: ExtractionConfigUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_extraction_config(store, config_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Extraction config not found")
    return result


@router.delete("/extraction-configs/{config_id}", status_code=204)
def delete_extraction_config(config_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_extraction_config(store, config_id):
        raise HTTPException(status_code=404, detail="Extraction config not found")
    return None


# Validation Rule Endpoints
@router.get("/validation-rules", response_model=PaginatedValidationRules)
def list_validation_rules(
    search: Optional[str] = Query(default=None),
    rule_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_validation_rules(store, search, rule_type, severity, is_active, page, page_size)


@router.post("/validation-rules", response_model=ValidationRuleResponse, status_code=201)
def create_validation_rule(
    body: ValidationRuleCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_validation_rule(store, body)


@router.get("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def get_validation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_validation_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.put("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def update_validation_rule(
    rule_id: str,
    body: ValidationRuleUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_validation_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.delete("/validation-rules/{rule_id}", status_code=204)
def delete_validation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_validation_rule(store, rule_id):
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return None


# Pipeline Endpoints
@router.get("/pipelines", response_model=PaginatedPipelines)
def list_pipelines(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_pipelines(store, search, status, page, page_size)


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_pipeline(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_pipeline(store, pipeline_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(
    pipeline_id: str,
    body: PipelineUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_pipeline(store, pipeline_id):
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/execute", response_model=PipelineExecutionResponse, status_code=201)
def execute_pipeline(
    pipeline_id: str,
    document_id: str = None,
    parameters: Optional[dict[str, Any]] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_pipeline(store, pipeline_id, document_id, parameters)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline or document not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Execution Endpoints
@router.get("/executions", response_model=PaginatedExecutions)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    document_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_executions(store, pipeline_id, document_id, status, sort_by, order, page, page_size)


@router.get("/executions/{execution_id}", response_model=PipelineExecutionResponse)
def get_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{execution_id}/cancel", response_model=PipelineExecutionResponse)
def cancel_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/executions/{execution_id}/retry", response_model=PipelineExecutionResponse, status_code=201)
def retry_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.retry_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Agent Endpoints
@router.get("/agents", response_model=PaginatedAgents)
def list_agents(
    search: Optional[str] = Query(default=None),
    agent_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_agents(store, search, agent_type, is_active, page, page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return None


# Integration Endpoints
@router.get("/integrations", response_model=PaginatedIntegrations)
def list_integrations(
    search: Optional[str] = Query(default=None),
    integration_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_integrations(store, search, integration_type, is_active, page, page_size)


@router.post("/integrations", response_model=IntegrationResponse, status_code=201)
def create_integration(
    body: IntegrationCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_integration(store, body)


@router.get("/integrations/{integration_id}", response_model=IntegrationResponse)
def get_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.put("/integrations/{integration_id}", response_model=IntegrationResponse)
def update_integration(
    integration_id: str,
    body: IntegrationUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.delete("/integrations/{integration_id}", status_code=204)
def delete_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_integration(store, integration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Integration not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return None


@router.post("/integrations/{integration_id}/test")
def test_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.test_integration(store, integration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


# Workflow Endpoints
@router.get("/workflows", response_model=PaginatedWorkflows)
def list_workflows(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    trigger_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_workflows(store, search, status, trigger_type, page, page_size)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(
    body: WorkflowCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_workflow(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: str,
    body: WorkflowUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_workflow(store, workflow_id):
        raise HTTPException(status_code=404, detail="Workflow not found")
    return None


@router.post("/workflows/{workflow_id}/trigger", response_model=WorkflowRunResponse, status_code=201)
def trigger_workflow(
    workflow_id: str,
    input_data: Optional[dict[str, Any]] = None,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.trigger_workflow(store, workflow_id, input_data)
    if result is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Workflow Run Endpoints
@router.get("/workflow-runs", response_model=PaginatedWorkflowRuns)
def list_workflow_runs(
    workflow_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_workflow_runs(store, workflow_id, status, sort_by, order, page, page_size)


@router.get("/workflow-runs/{run_id}", response_model=WorkflowRunResponse)
def get_workflow_run(run_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow_run(store, run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow run not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query(default="week"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit)