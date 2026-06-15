from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    DocumentCreateRequest,
    DocumentUpdateRequest,
    DocumentResponse,
    DocumentListResponse,
    ExtractionOptionsRequest,
    ExtractionJobResponse,
    ExtractionJobListResponse,
    ExtractedDataResponse,
    ExtractedDataUpdateRequest,
    ExtractedDataListResponse,
    ValidationRuleCreateRequest,
    ValidationRuleUpdateRequest,
    ValidationRuleResponse,
    ValidationRuleListResponse,
    ValidationResultListResponse,
    WorkflowCreateRequest,
    WorkflowUpdateRequest,
    WorkflowResponse,
    WorkflowListResponse,
    WorkflowExecuteRequest,
    WorkflowExecutionResponse,
    WorkflowExecutionListResponse,
    AgentCreateRequest,
    AgentUpdateRequest,
    AgentResponse,
    AgentListResponse,
    ConfigurationCreateRequest,
    ConfigurationUpdateRequest,
    ConfigurationResponse,
    ConfigurationListResponse,
    IntegrationCreateRequest,
    IntegrationUpdateRequest,
    IntegrationResponse,
    IntegrationListResponse,
    IntegrationTestResponse,
    DashboardStatsResponse,
    ActivityListResponse,
)

router = APIRouter()


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        search=search,
        status=status,
        document_type=document_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_document(store, body)


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.post("/documents/{document_id}/extract", response_model=ExtractionJobResponse, status_code=201)
def extract_document(
    document_id: str,
    body: Optional[ExtractionOptionsRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    doc = core.get_document(store, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if body and body.agent_id:
        agent = core.get_agent(store, body.agent_id)
        if not agent:
            raise HTTPException(status_code=404, detail="Agent not found")
    
    if body and body.configuration_id:
        config = core.get_configuration(store, body.configuration_id)
        if not config:
            raise HTTPException(status_code=404, detail="Configuration not found")
    
    return core.create_extraction_job(store, document_id, body)


# Extraction Job Endpoints
@router.get("/extraction-jobs", response_model=ExtractionJobListResponse)
def list_extraction_jobs(
    document_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    agent_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_extraction_jobs(
        store,
        document_id=document_id,
        status=status,
        agent_id=agent_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/extraction-jobs/{job_id}", response_model=ExtractionJobResponse)
def get_extraction_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_extraction_job(store, job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Extraction job not found")
    return result


@router.post("/extraction-jobs/{job_id}/cancel", response_model=ExtractionJobResponse)
def cancel_extraction_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_extraction_job(store, job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Extraction job not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Cannot cancel job in current status")
    return result


# Extracted Data Endpoints
@router.get("/extracted-data", response_model=ExtractedDataListResponse)
def list_extracted_data(
    document_id: Optional[str] = Query(default=None),
    job_id: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    field_name: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_extracted_data_list(
        store,
        document_id=document_id,
        job_id=job_id,
        validation_status=validation_status,
        field_name=field_name,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/extracted-data/{data_id}", response_model=ExtractedDataResponse)
def get_extracted_data(
    data_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_extracted_data(store, data_id)
    if not result:
        raise HTTPException(status_code=404, detail="Extracted data not found")
    return result


@router.put("/extracted-data/{data_id}", response_model=ExtractedDataResponse)
def update_extracted_data(
    data_id: str,
    body: ExtractedDataUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_extracted_data(store, data_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Extracted data not found")
    return result


# Validation Rule Endpoints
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
    return core.get_validation_rules(
        store,
        search=search,
        rule_type=rule_type,
        field_name=field_name,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validation-rules", response_model=ValidationRuleResponse, status_code=201)
def create_validation_rule(
    body: ValidationRuleCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_validation_rule(store, body)


@router.get("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def get_validation_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.put("/validation-rules/{rule_id}", response_model=ValidationRuleResponse)
def update_validation_rule(
    rule_id: str,
    body: ValidationRuleUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation_rule(store, rule_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return result


@router.delete("/validation-rules/{rule_id}", status_code=204)
def delete_validation_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_validation_rule(store, rule_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation rule not found")
    return None


# Validation Results Endpoints
@router.get("/validation-results", response_model=ValidationResultListResponse)
def list_validation_results(
    extracted_data_id: Optional[str] = Query(default=None),
    rule_id: Optional[str] = Query(default=None),
    is_valid: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validation_results(
        store,
        extracted_data_id=extracted_data_id,
        rule_id=rule_id,
        is_valid=is_valid,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


# Workflow Endpoints
@router.get("/workflows", response_model=WorkflowListResponse)
def list_workflows(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    trigger_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workflows(
        store,
        search=search,
        status=status,
        trigger_type=trigger_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/workflows", response_model=WorkflowResponse, status_code=201)
def create_workflow(
    body: WorkflowCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_workflow(store, body)


@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(
    workflow_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_workflow(store, workflow_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: str,
    body: WorkflowUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_workflow(store, workflow_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return result


@router.delete("/workflows/{workflow_id}", status_code=204)
def delete_workflow(
    workflow_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_workflow(store, workflow_id)
    if not success:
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
    if workflow.get("status") != "active":
        raise HTTPException(status_code=422, detail="Workflow must be active to execute")
    return core.execute_workflow(store, workflow_id, body)


# Workflow Execution Endpoints
@router.get("/workflow-executions", response_model=WorkflowExecutionListResponse)
def list_workflow_executions(
    workflow_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_workflow_executions(
        store,
        workflow_id=workflow_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/workflow-executions/{execution_id}", response_model=WorkflowExecutionResponse)
def get_workflow_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_workflow_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workflow execution not found")
    return result


# Agent Endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None, max_length=255),
    agent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_agents(
        store,
        search=search,
        agent_type=agent_type,
        status=status,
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
    return core.create_agent(store, body)


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_agent(store, agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_agent(store, agent_id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# Configuration Endpoints
@router.get("/configurations", response_model=ConfigurationListResponse)
def list_configurations(
    search: Optional[str] = Query(default=None, max_length=255),
    config_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_configurations(
        store,
        search=search,
        config_type=config_type,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/configurations", response_model=ConfigurationResponse, status_code=201)
def create_configuration(
    body: ConfigurationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_configuration(store, body)


@router.get("/configurations/{config_id}", response_model=ConfigurationResponse)
def get_configuration(
    config_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_configuration(store, config_id)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return result


@router.put("/configurations/{config_id}", response_model=ConfigurationResponse)
def update_configuration(
    config_id: str,
    body: ConfigurationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_configuration(store, config_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return result


@router.delete("/configurations/{config_id}", status_code=204)
def delete_configuration(
    config_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_configuration(store, config_id)
    if not success:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return None


# Integration Endpoints
@router.get("/integrations", response_model=IntegrationListResponse)
def list_integrations(
    search: Optional[str] = Query(default=None, max_length=255),
    integration_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_integrations(
        store,
        search=search,
        integration_type=integration_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/integrations", response_model=IntegrationResponse, status_code=201)
def create_integration(
    body: IntegrationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_integration(store, body)


@router.get("/integrations/{integration_id}", response_model=IntegrationResponse)
def get_integration(
    integration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.put("/integrations/{integration_id}", response_model=IntegrationResponse)
def update_integration(
    integration_id: str,
    body: IntegrationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_integration(store, integration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


@router.delete("/integrations/{integration_id}", status_code=204)
def delete_integration(
    integration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_integration(store, integration_id)
    if not success:
        raise HTTPException(status_code=404, detail="Integration not found")
    return None


@router.post("/integrations/{integration_id}/test", response_model=IntegrationTestResponse)
def test_integration(
    integration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.test_integration(store, integration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Integration not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query(default="week"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, period)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit)