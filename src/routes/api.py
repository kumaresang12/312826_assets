from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    DocumentCreateRequest, DocumentUpdateRequest, DocumentResponse, DocumentListResponse,
    ProcessDocumentRequest, ExtractionUpdateRequest, ExtractionResponse, ExtractionListResponse,
    ValidateExtractionRequest, ValidationResultResponse, ValidationRuleCreateRequest,
    ValidationRuleUpdateRequest, ValidationRuleResponse, ValidationRuleListResponse,
    PipelineCreateRequest, PipelineUpdateRequest, PipelineResponse, PipelineListResponse,
    PipelineExecutionResponse, PipelineExecutionListResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse, AgentListResponse,
    AgentTestRequest, AgentTestResponse,
    IntegrationCreateRequest, IntegrationUpdateRequest, IntegrationResponse, IntegrationListResponse,
    IntegrationTestResponse,
    WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowResponse, WorkflowListResponse,
    WorkflowExecuteRequest, WorkflowExecutionResponse, WorkflowExecutionListResponse,
    DashboardStatsResponse, DashboardActivityResponse,
    ConfigurationTemplateCreateRequest, ConfigurationTemplateUpdateRequest,
    ConfigurationTemplateResponse, ConfigurationTemplateListResponse,
)

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Documents
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(store, search, status, document_type, source, sort_by, order, page, page_size)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_document(store, body)


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(document_id: str, body: DocumentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_document(store, document_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.post("/documents/{document_id}/process", response_model=PipelineExecutionResponse, status_code=201)
def process_document(
    document_id: str,
    body: Optional[ProcessDocumentRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    doc = core.get_document(store, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    result = core.process_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=422, detail="No suitable pipeline found for document type")
    return result


# Extractions
@router.get("/extractions", response_model=ExtractionListResponse)
def list_extractions(
    document_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    confidence_min: Optional[float] = Query(default=None, ge=0, le=1),
    confidence_max: Optional[float] = Query(default=None, ge=0, le=1),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_extractions(store, document_id, status, confidence_min, confidence_max, sort_by, order, page, page_size)


@router.get("/extractions/{extraction_id}", response_model=ExtractionResponse)
def get_extraction(extraction_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_extraction(store, extraction_id)
    if not result:
        raise HTTPException(status_code=404, detail="Extraction not found")
    return result


@router.put("/extractions/{extraction_id}", response_model=ExtractionResponse)
def update_extraction(extraction_id: str, body: ExtractionUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_extraction(store, extraction_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Extraction not found")
    return result


@router.post("/extractions/{extraction_id}/validate", response_model=ValidationResultResponse, status_code=201)
def validate_extraction(
    extraction_id: str,
    body: Optional[ValidateExtractionRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    extraction = core.get_extraction(store, extraction_id)
    if not extraction:
        raise HTTPException(status_code=404, detail="Extraction not found")
    return core.validate_extraction(store, extraction_id, body)


# Validation Rules
@router.get("/validation-rules", response_model=ValidationRuleListResponse)
def list_validation_rules(
    search: Optional[str] = Query(default=None, max_length=255),
    rule_type: Optional[str] = Query(default=None),
    field_name: Optional[str] = Query(default=None, max_length=100),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validation_rules(store, search, rule_type, field_name, is_active, sort_by, order, page, page_size)


@router.post("/validation-rules", response_model=ValidationRuleResponse, status_code=201)
def create_validation_rule(body: ValidationRuleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_validation_rule(store, body)


@router.get("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def get_validation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_validation_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.put("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def update_validation_rule(rule_id: str, body: ValidationRuleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_validation_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.delete("/validation-rules/{rule_id}", status_code=204)
def delete_validation_rule(rule_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_validation_rule(store, rule_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return None


# Pipelines
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None, max_length=255),
    is_active: Optional[bool] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(store, search, is_active, document_type, sort_by, order, page, page_size)


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(body: PipelineCreateRequest, store: dict[str, Any] = Depends(get_store)):
    for step in body.steps:
        if not core.get_agent(store, step.agent_id):
            raise HTTPException(status_code=404, detail=f"Agent {step.agent_id} not found")
    return core.create_pipeline(store, body)


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_pipeline(store, pipeline_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(pipeline_id: str, body: PipelineUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    if body.steps:
        for step in body.steps:
            if not core.get_agent(store, step.agent_id):
                raise HTTPException(status_code=404, detail=f"Agent {step.agent_id} not found")
    result = core.update_pipeline(store, pipeline_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(pipeline_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_pipeline(store, pipeline_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


# Pipeline Executions
@router.get("/pipeline-executions", response_model=PipelineExecutionListResponse)
def list_pipeline_executions(
    pipeline_id: Optional[str] = Query(default=None),
    document_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    started_after: Optional[datetime] = Query(default=None),
    started_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipeline_executions(store, pipeline_id, document_id, status, started_after, started_before, sort_by, order, page, page_size)


@router.get("/pipeline-executions/{execution_id}", response_model=PipelineExecutionResponse)
def get_pipeline_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_pipeline_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline execution not found")
    return result


@router.post("/pipeline-executions/{execution_id}/cancel", response_model=PipelineExecutionResponse)
def cancel_pipeline_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_pipeline_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline execution not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot cancel execution in current state")
    return result


@router.post("/pipeline-executions/{execution_id}/retry", response_model=PipelineExecutionResponse, status_code=201)
def retry_pipeline_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    original = core.get_pipeline_execution(store, execution_id)
    if not original:
        raise HTTPException(status_code=404, detail="Pipeline execution not found")
    if original["status"] != "failed":
        raise HTTPException(status_code=422, detail="Can only retry failed executions")
    return core.retry_pipeline_execution(store, execution_id)


# Agents
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    agent_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(store, search, agent_type, is_active, sort_by, order, page, page_size)


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(agent_id: str, body: AgentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_agent(store, agent_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


@router.post("/agents/{agent_id}/test", response_model=AgentTestResponse)
def test_agent(agent_id: str, body: AgentTestRequest, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return core.test_agent(store, agent_id, body)


# Integrations
@router.get("/integrations", response_model=IntegrationListResponse)
def list_integrations(
    search: Optional[str] = Query(default=None, max_length=255),
    integration_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_integrations(store, search, integration_type, is_active, sort_by, order, page, page_size)


@router.post("/integrations", response_model=IntegrationResponse, status_code=201)
def create_integration(body: IntegrationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_integration(store, body)


@router.get("/integrations/{integration_id}", response_model=IntegrationResponse)
def get_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.put("/integrations/{integration_id}", response_model=IntegrationResponse)
def update_integration(integration_id: str, body: IntegrationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.delete("/integrations/{integration_id}", status_code=204)
def delete_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_integration(store, integration_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Integration not found")
    return None


@router.post("/integrations/{integration_id}/test", response_model=IntegrationTestResponse)
def test_integration(integration_id: str, store: dict[str, Any] = Depends(get_store)):
    integration = core.get_integration(store, integration_id)
    if not integration:
        raise HTTPException(status_code=404, detail="Integration not found")
    return core.test_integration(store, integration_id)


# Workflows
@router.get("/workflows", response_model=WorkflowListResponse)
def list_workflows(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    trigger_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workflows(store, search, status, trigger_type, sort_by, order, page, page_size)


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(body: WorkflowCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(workflow_id: str, body: WorkflowUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(workflow_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_workflow(store, workflow_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return None


@router.post("/workflows/{workflow_id}/execute", response_model=WorkflowExecutionResponse, status_code=201)
def execute_workflow(
    workflow_id: str,
    body: Optional[WorkflowExecuteRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    workflow = core.get_workflow(store, workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if workflow["status"] != "active":
        raise HTTPException(status_code=422, detail="Workflow must be active to execute")
    return core.execute_workflow(store, workflow_id, body)


# Workflow Executions
@router.get("/workflow-executions", response_model=WorkflowExecutionListResponse)
def list_workflow_executions(
    workflow_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    started_after: Optional[datetime] = Query(default=None),
    started_before: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workflow_executions(store, workflow_id, status, started_after, started_before, sort_by, order, page, page_size)


@router.get("/workflow-executions/{execution_id}", response_model=WorkflowExecutionResponse)
def get_workflow_execution(execution_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_workflow_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow execution not found")
    return result


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query(default="week"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, period)


@router.get("/dashboard/activity", response_model=DashboardActivityResponse)
def get_dashboard_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_activity(store, limit)


# Configuration Templates
@router.get("/configuration-templates", response_model=ConfigurationTemplateListResponse)
def list_configuration_templates(
    search: Optional[str] = Query(default=None, max_length=255),
    template_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_configuration_templates(store, search, template_type, sort_by, order, page, page_size)


@router.post("/configuration-templates", response_model=ConfigurationTemplateResponse, status_code=201)
def create_configuration_template(body: ConfigurationTemplateCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_configuration_template(store, body)


@router.get("/configuration-templates/{template_id}", response_model=ConfigurationTemplateResponse)
def get_configuration_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_configuration_template(store, template_id)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration template not found")
    return result


@router.put("/configuration-templates/{template_id}", response_model=ConfigurationTemplateResponse)
def update_configuration_template(template_id: str, body: ConfigurationTemplateUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_configuration_template(store, template_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration template not found")
    return result


@router.delete("/configuration-templates/{template_id}", status_code=204)
def delete_configuration_template(template_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_configuration_template(store, template_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Configuration template not found")
    return None