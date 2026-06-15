import uuid
import base64
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    DocumentCreateRequest,
    DocumentUpdateRequest,
    ExtractionOptionsRequest,
    ExtractedDataUpdateRequest,
    ValidationRuleCreateRequest,
    ValidationRuleUpdateRequest,
    WorkflowCreateRequest,
    WorkflowUpdateRequest,
    WorkflowExecuteRequest,
    AgentCreateRequest,
    AgentUpdateRequest,
    ConfigurationCreateRequest,
    ConfigurationUpdateRequest,
    IntegrationCreateRequest,
    IntegrationUpdateRequest,
)
from src.database import get_store


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    content = base64.b64decode(data.content_base64)
    file_size = len(content)
    storage_path = f"/storage/documents/{record_id}/{data.filename}"
    
    record = {
        "id": record_id,
        "filename": data.filename,
        "document_type": data.document_type,
        "mime_type": data.mime_type,
        "file_size_bytes": file_size,
        "status": "pending",
        "metadata": data.metadata,
        "storage_path": storage_path,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    
    log_activity(
        store,
        activity_type="document_uploaded",
        entity_type="document",
        entity_id=record_id,
        entity_name=data.filename,
        description=f"Document '{data.filename}' uploaded",
    )
    
    return record


def get_documents(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    document_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("filename", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdateRequest) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    
    running_jobs = [
        j for j in store["extraction_jobs"].values()
        if j.get("document_id") == document_id and j.get("status") == "running"
    ]
    if running_jobs:
        return False
    
    jobs_to_delete = [j["id"] for j in store["extraction_jobs"].values() if j.get("document_id") == document_id]
    for job_id in jobs_to_delete:
        del store["extraction_jobs"][job_id]
    
    data_to_delete = [d["id"] for d in store["extracted_data"].values() if d.get("document_id") == document_id]
    for data_id in data_to_delete:
        del store["extracted_data"][data_id]
    
    del store["documents"][document_id]
    return True


# Extraction Job Functions
def create_extraction_job(
    store: dict[str, Any],
    document_id: str,
    options: Optional[ExtractionOptionsRequest],
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    priority = "normal"
    agent_id = None
    configuration_id = None
    
    if options:
        priority = options.priority or "normal"
        agent_id = options.agent_id
        configuration_id = options.configuration_id
    
    record = {
        "id": record_id,
        "document_id": document_id,
        "agent_id": agent_id,
        "configuration_id": configuration_id,
        "status": "queued",
        "priority": priority,
        "progress_percent": 0,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["extraction_jobs"][record_id] = record
    
    doc = store["documents"].get(document_id)
    doc_name = doc.get("filename", "Unknown") if doc else "Unknown"
    
    log_activity(
        store,
        activity_type="extraction_started",
        entity_type="extraction_job",
        entity_id=record_id,
        entity_name=doc_name,
        description=f"Extraction started for document '{doc_name}'",
    )
    
    return record


def get_extraction_jobs(
    store: dict[str, Any],
    document_id: str = None,
    status: str = None,
    agent_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["extraction_jobs"].values())
    
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_extraction_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    return store["extraction_jobs"].get(job_id)


def cancel_extraction_job(store: dict[str, Any], job_id: str):
    record = store["extraction_jobs"].get(job_id)
    if not record:
        return None
    
    if record.get("status") not in ("queued", "running"):
        return "invalid_status"
    
    record["status"] = "failed"
    record["error_message"] = "Job cancelled by user"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# Extracted Data Functions
def get_extracted_data_list(
    store: dict[str, Any],
    document_id: str = None,
    job_id: str = None,
    validation_status: str = None,
    field_name: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["extracted_data"].values())
    
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]
    
    if validation_status:
        items = [i for i in items if i.get("validation_status") == validation_status]
    
    if field_name:
        items = [i for i in items if i.get("field_name") == field_name]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_extracted_data(store: dict[str, Any], data_id: str) -> Optional[dict]:
    return store["extracted_data"].get(data_id)


def update_extracted_data(store: dict[str, Any], data_id: str, data: ExtractedDataUpdateRequest) -> Optional[dict]:
    record = store["extracted_data"].get(data_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    if "field_value" in updates and not record.get("is_manually_corrected"):
        record["original_value"] = record.get("field_value")
        record["is_manually_corrected"] = True
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


# Validation Rule Functions
def create_validation_rule(store: dict[str, Any], data: ValidationRuleCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "rule_type": data.rule_type,
        "field_name": data.field_name,
        "rule_definition": data.rule_definition,
        "error_message": data.error_message,
        "priority": data.priority,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["validation_rules"][record_id] = record
    return record


def get_validation_rules(
    store: dict[str, Any],
    search: str = None,
    rule_type: str = None,
    field_name: str = None,
    is_active: bool = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["validation_rules"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    
    if field_name:
        items = [i for i in items if i.get("field_name") == field_name]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_validation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["validation_rules"].get(rule_id)


def update_validation_rule(store: dict[str, Any], rule_id: str, data: ValidationRuleUpdateRequest) -> Optional[dict]:
    record = store["validation_rules"].get(rule_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_validation_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["validation_rules"]:
        return False
    
    results_to_delete = [r["id"] for r in store["validation_results"].values() if r.get("rule_id") == rule_id]
    for result_id in results_to_delete:
        del store["validation_results"][result_id]
    
    del store["validation_rules"][rule_id]
    return True


# Validation Result Functions
def get_validation_results(
    store: dict[str, Any],
    extracted_data_id: str = None,
    rule_id: str = None,
    is_valid: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["validation_results"].values())
    
    if extracted_data_id:
        items = [i for i in items if i.get("extracted_data_id") == extracted_data_id]
    
    if rule_id:
        items = [i for i in items if i.get("rule_id") == rule_id]
    
    if is_valid is not None:
        items = [i for i in items if i.get("is_valid") == is_valid]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Workflow Functions
def create_workflow(store: dict[str, Any], data: WorkflowCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    steps = [s.model_dump() for s in data.steps]
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "trigger_type": data.trigger_type,
        "trigger_config": data.trigger_config,
        "steps": steps,
        "status": data.status or "draft",
        "last_run_at": None,
        "run_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    return record


def get_workflows(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    trigger_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["workflows"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if trigger_type:
        items = [i for i in items if i.get("trigger_type") == trigger_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdateRequest) -> Optional[dict]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    if "steps" in updates and updates["steps"] is not None:
        updates["steps"] = [s.model_dump() if hasattr(s, 'model_dump') else s for s in updates["steps"]]
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    
    executions_to_delete = [e["id"] for e in store["workflow_executions"].values() if e.get("workflow_id") == workflow_id]
    for exec_id in executions_to_delete:
        del store["workflow_executions"][exec_id]
    
    del store["workflows"][workflow_id]
    return True


def execute_workflow(store: dict[str, Any], workflow_id: str, request: Optional[WorkflowExecuteRequest]) -> dict:
    workflow = store["workflows"].get(workflow_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    input_params = None
    if request:
        input_params = {
            "document_ids": request.document_ids,
            "parameters": request.parameters,
        }
    
    total_steps = len(workflow.get("steps", []))
    
    record = {
        "id": record_id,
        "workflow_id": workflow_id,
        "status": "pending",
        "current_step": 0,
        "total_steps": total_steps,
        "input_parameters": input_params,
        "output_data": None,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["workflow_executions"][record_id] = record
    
    workflow["run_count"] = workflow.get("run_count", 0) + 1
    workflow["last_run_at"] = now
    workflow["updated_at"] = now
    
    log_activity(
        store,
        activity_type="workflow_executed",
        entity_type="workflow",
        entity_id=workflow_id,
        entity_name=workflow.get("name", "Unknown"),
        description=f"Workflow '{workflow.get('name', 'Unknown')}' executed",
    )
    
    return record


# Workflow Execution Functions
def get_workflow_executions(
    store: dict[str, Any],
    workflow_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["workflow_executions"].values())
    
    if workflow_id:
        items = [i for i in items if i.get("workflow_id") == workflow_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_workflow_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["workflow_executions"].get(execution_id)


# Agent Functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "agent_type": data.agent_type,
        "version": data.version,
        "capabilities": data.capabilities or [],
        "configuration": data.configuration,
        "status": data.status or "active",
        "last_heartbeat_at": None,
        "jobs_processed": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    
    log_activity(
        store,
        activity_type="agent_registered",
        entity_type="agent",
        entity_id=record_id,
        entity_name=data.name,
        description=f"Agent '{data.name}' registered",
    )
    
    return record


def get_agents(
    store: dict[str, Any],
    search: str = None,
    agent_type: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["agents"].get(agent_id)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    
    for job in store["extraction_jobs"].values():
        if job.get("agent_id") == agent_id:
            job["agent_id"] = None
    
    del store["agents"][agent_id]
    return True


# Configuration Functions
def create_configuration(store: dict[str, Any], data: ConfigurationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "config_type": data.config_type,
        "config_data": data.config_data,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    store["configurations"][record_id] = record
    return record


def get_configurations(
    store: dict[str, Any],
    search: str = None,
    config_type: str = None,
    is_active: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["configurations"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if config_type:
        items = [i for i in items if i.get("config_type") == config_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_configuration(store: dict[str, Any], config_id: str) -> Optional[dict]:
    return store["configurations"].get(config_id)


def update_configuration(store: dict[str, Any], config_id: str, data: ConfigurationUpdateRequest) -> Optional[dict]:
    record = store["configurations"].get(config_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_configuration(store: dict[str, Any], config_id: str) -> bool:
    if config_id not in store["configurations"]:
        return False
    
    for job in store["extraction_jobs"].values():
        if job.get("configuration_id") == config_id:
            job["configuration_id"] = None
    
    del store["configurations"][config_id]
    return True


# Integration Functions
def create_integration(store: dict[str, Any], data: IntegrationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "integration_type": data.integration_type,
        "connection_config": data.connection_config,
        "credentials": data.credentials,
        "status": "disconnected",
        "last_connected_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store["integrations"][record_id] = record
    return record


def get_integrations(
    store: dict[str, Any],
    search: str = None,
    integration_type: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["integrations"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if integration_type:
        items = [i for i in items if i.get("integration_type") == integration_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    response_items = []
    for item in paginated:
        item_copy = {k: v for k, v in item.items() if k != "credentials"}
        response_items.append(item_copy)
    
    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    return {k: v for k, v in record.items() if k != "credentials"}


def update_integration(store: dict[str, Any], integration_id: str, data: IntegrationUpdateRequest) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {k: v for k, v in record.items() if k != "credentials"}


def delete_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["integrations"]:
        return False
    del store["integrations"][integration_id]
    return True


def test_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    
    record["status"] = "connected"
    record["last_connected_at"] = now
    record["error_message"] = None
    record["updated_at"] = now
    
    log_activity(
        store,
        activity_type="integration_connected",
        entity_type="integration",
        entity_id=integration_id,
        entity_name=record.get("name", "Unknown"),
        description=f"Integration '{record.get('name', 'Unknown')}' connected successfully",
    )
    
    return {
        "success": True,
        "message": "Connection successful",
        "latency_ms": 42,
        "tested_at": now,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], period: str = "week") -> dict:
    documents = list(store["documents"].values())
    jobs = list(store["extraction_jobs"].values())
    workflows = list(store["workflows"].values())
    agents = list(store["agents"].values())
    integrations = list(store["integrations"].values())
    validation_results = list(store["validation_results"].values())
    
    total_documents = len(documents)
    documents_processed = sum(1 for d in documents if d.get("status") in ("extracted", "validated"))
    documents_pending = sum(1 for d in documents if d.get("status") == "pending")
    documents_failed = sum(1 for d in documents if d.get("status") == "failed")
    
    extraction_jobs_running = sum(1 for j in jobs if j.get("status") == "running")
    extraction_jobs_completed = sum(1 for j in jobs if j.get("status") == "completed")
    
    total_validations = len(validation_results)
    valid_count = sum(1 for v in validation_results if v.get("is_valid") is True)
    validation_success_rate = (valid_count / total_validations * 100) if total_validations > 0 else 0.0
    
    active_workflows = sum(1 for w in workflows if w.get("status") == "active")
    active_agents = sum(1 for a in agents if a.get("status") == "active")
    connected_integrations = sum(1 for i in integrations if i.get("status") == "connected")
    
    today = date.today()
    if period == "today":
        days = 1
    elif period == "week":
        days = 7
    elif period == "month":
        days = 30
    elif period == "year":
        days = 365
    else:
        days = 7
    
    processing_trend = []
    for i in range(days):
        day = today - timedelta(days=days - 1 - i)
        count = sum(
            1 for d in documents
            if d.get("created_at") and d["created_at"].date() == day
        )
        processing_trend.append({"date": day, "count": count})
    
    return {
        "total_documents": total_documents,
        "documents_processed": documents_processed,
        "documents_pending": documents_pending,
        "documents_failed": documents_failed,
        "extraction_jobs_running": extraction_jobs_running,
        "extraction_jobs_completed": extraction_jobs_completed,
        "validation_success_rate": round(validation_success_rate, 2),
        "active_workflows": active_workflows,
        "active_agents": active_agents,
        "connected_integrations": connected_integrations,
        "processing_trend": processing_trend,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


# Activity Logging
def log_activity(
    store: dict[str, Any],
    activity_type: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
    description: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "description": description,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    if store.get("documents"):
        return
    
    now = datetime.utcnow()
    
    # Create Agents
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Invoice Extractor",
        "description": "Specialized agent for extracting data from invoices",
        "agent_type": "extractor",
        "version": "2.1.0",
        "capabilities": ["invoice", "receipt", "ocr"],
        "configuration": {"ocr_engine": "tesseract", "confidence_threshold": 0.85},
        "status": "active",
        "last_heartbeat_at": now,
        "jobs_processed": 142,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Contract Analyzer",
        "description": "AI-powered contract analysis and extraction",
        "agent_type": "extractor",
        "version": "1.5.2",
        "capabilities": ["contract", "legal", "nlp"],
        "configuration": {"model": "gpt-4", "extract_clauses": True},
        "status": "active",
        "last_heartbeat_at": now - timedelta(minutes=5),
        "jobs_processed": 89,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(minutes=5),
    }
    
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Data Validator",
        "description": "Validates extracted data against business rules",
        "agent_type": "validator",
        "version": "1.2.0",
        "capabilities": ["validation", "formatting", "normalization"],
        "configuration": {"strict_mode": True},
        "status": "active",
        "last_heartbeat_at": now - timedelta(minutes=2),
        "jobs_processed": 256,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(minutes=2),
    }
    
    # Create Configurations
    config1_id = str(uuid.uuid4())
    store["configurations"][config1_id] = {
        "id": config1_id,
        "name": "Standard Invoice Extraction",
        "description": "Default configuration for invoice processing",
        "config_type": "extraction",
        "config_data": {
            "fields": ["invoice_number", "date", "total", "vendor", "line_items"],
            "ocr_settings": {"language": "en", "enhance_image": True},
        },
        "is_active": True,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5),
    }
    
    config2_id = str(uuid.uuid4())
    store["configurations"][config2_id] = {
        "id": config2_id,
        "name": "Contract Validation Rules",
        "description": "Validation rules for contract documents",
        "config_type": "validation",
        "config_data": {
            "required_fields": ["party_a", "party_b", "effective_date", "termination_clause"],
            "date_format": "YYYY-MM-DD",
        },
        "is_active": True,
        "created_at": now - timedelta(days=22),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create Integrations
    int1_id = str(uuid.uuid4())
    store["integrations"][int1_id] = {
        "id": int1_id,
        "name": "AWS S3 Storage",
        "description": "Primary document storage",
        "integration_type": "file_storage",
        "connection_config": {"bucket": "documents-prod", "region": "us-east-1"},
        "credentials": {"access_key": "***", "secret_key": "***"},
        "status": "connected",
        "last_connected_at": now - timedelta(hours=1),
        "error_message": None,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(hours=1),
    }
    
    int2_id = str(uuid.uuid4())
    store["integrations"][int2_id] = {
        "id": int2_id,
        "name": "ERP API",
        "description": "Enterprise resource planning system integration",
        "integration_type": "api",
        "connection_config": {"base_url": "https://erp.company.com/api/v2", "timeout": 30},
        "credentials": {"api_key": "***"},
        "status": "connected",
        "last_connected_at": now - timedelta(minutes=30),
        "error_message": None,
        "created_at": now - timedelta(days=32),
        "updated_at": now - timedelta(minutes=30),
    }
    
    # Create Documents
    doc1_id = str(uuid.uuid4())
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "filename": "invoice_2024_001.pdf",
        "document_type": "invoice",
        "mime_type": "application/pdf",
        "file_size_bytes": 245678,
        "status": "validated",
        "metadata": {"vendor": "Acme Corp", "po_number": "PO-2024-0042"},
        "storage_path": f"/storage/documents/{doc1_id}/invoice_2024_001.pdf",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=4),
    }
    
    doc2_id = str(uuid.uuid4())
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "filename": "contract_techstart_2024.pdf",
        "document_type": "contract",
        "mime_type": "application/pdf",
        "file_size_bytes": 892341,
        "status": "extracted",
        "metadata": {"client": "TechStart Inc", "contract_type": "service_agreement"},
        "storage_path": f"/storage/documents/{doc2_id}/contract_techstart_2024.pdf",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2),
    }
    
    doc3_id = str(uuid.uuid4())
    store["documents"][doc3_id] = {
        "id": doc3_id,
        "filename": "receipt_travel_march.jpg",
        "document_type": "receipt",
        "mime_type": "image/jpeg",
        "file_size_bytes": 156789,
        "status": "processing",
        "metadata": {"expense_category": "travel", "department": "sales"},
        "storage_path": f"/storage/documents/{doc3_id}/receipt_travel_march.jpg",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=6),
    }
    
    doc4_id = str(uuid.uuid4())
    store["documents"][doc4_id] = {
        "id": doc4_id,
        "filename": "quarterly_report_q1_2024.pdf",
        "document_type": "report",
        "mime_type": "application/pdf",
        "file_size_bytes": 1245678,
        "status": "pending",
        "metadata": {"quarter": "Q1", "year": 2024},
        "storage_path": f"/storage/documents/{doc4_id}/quarterly_report_q1_2024.pdf",
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }
    
    # Create Extraction Jobs
    job1_id = str(uuid.uuid4())
    store["extraction_jobs"][job1_id] = {
        "id": job1_id,
        "document_id": doc1_id,
        "agent_id": agent1_id,
        "configuration_id": config1_id,
        "status": "completed",
        "priority": "normal",
        "progress_percent": 100,
        "error_message": None,
        "started_at": now - timedelta(days=5, hours=2),
        "completed_at": now - timedelta(days=5, hours=1),
        "created_at": now - timedelta(days=5, hours=3),
        "updated_at": now - timedelta(days=5, hours=1),
    }
    
    job2_id = str(uuid.uuid4())
    store["extraction_jobs"][job2_id] = {
        "id": job2_id,
        "document_id": doc2_id,
        "agent_id": agent2_id,
        "configuration_id": None,
        "status": "completed",
        "priority": "high",
        "progress_percent": 100,
        "error_message": None,
        "started_at": now - timedelta(days=3, hours=1),
        "completed_at": now - timedelta(days=2, hours=23),
        "created_at": now - timedelta(days=3, hours=2),
        "updated_at": now - timedelta(days=2, hours=23),
    }
    
    job3_id = str(uuid.uuid4())
    store["extraction_jobs"][job3_id] = {
        "id": job3_id,
        "document_id": doc3_id,
        "agent_id": agent1_id,
        "configuration_id": config1_id,
        "status": "running",
        "priority": "normal",
        "progress_percent": 65,
        "error_message": None,
        "started_at": now - timedelta(hours=6),
        "completed_at": None,
        "created_at": now - timedelta(hours=7),
        "updated_at": now - timedelta(minutes=15),
    }
    
    # Create Extracted Data
    data1_id = str(uuid.uuid4())
    store["extracted_data"][data1_id] = {
        "id": data1_id,
        "document_id": doc1_id,
        "job_id": job1_id,
        "field_name": "invoice_number",
        "field_value": "INV-2024-001",
        "field_type": "text",
        "confidence_score": 0.98,
        "bounding_box": {"x": 100, "y": 50, "width": 150, "height": 20},
        "validation_status": "valid",
        "is_manually_corrected": False,
        "original_value": None,
        "created_at": now - timedelta(days=5, hours=1),
        "updated_at": now - timedelta(days=4),
    }
    
    data2_id = str(uuid.uuid4())
    store["extracted_data"][data2_id] = {
        "id": data2_id,
        "document_id": doc1_id,
        "job_id": job1_id,
        "field_name": "total_amount",
        "field_value": "2450.00",
        "field_type": "currency",
        "confidence_score": 0.95,
        "bounding_box": {"x": 400, "y": 600, "width": 100, "height": 25},
        "validation_status": "valid",
        "is_manually_corrected": False,
        "original_value": None,
        "created_at": now - timedelta(days=5, hours=1),
        "updated_at": now - timedelta(days=4),
    }
    
    data3_id = str(uuid.uuid4())
    store["extracted_data"][data3_id] = {
        "id": data3_id,
        "document_id": doc2_id,
        "job_id": job2_id,
        "field_name": "effective_date",
        "field_value": "2024-04-01",
        "field_type": "date",
        "confidence_score": 0.92,
        "bounding_box": {"x": 150, "y": 200, "width": 120, "height": 18},
        "validation_status": "valid",
        "is_manually_corrected": True,
        "original_value": "2024/04/01",
        "created_at": now - timedelta(days=2, hours=23),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create Validation Rules
    rule1_id = str(uuid.uuid4())
    store["validation_rules"][rule1_id] = {
        "id": rule1_id,
        "name": "Invoice Number Format",
        "description": "Validates invoice number follows standard format",
        "rule_type": "regex",
        "field_name": "invoice_number",
        "rule_definition": {"pattern": "^INV-\\d{4}-\\d{3}$"},
        "error_message": "Invoice number must match format INV-YYYY-NNN",
        "priority": 10,
        "is_active": True,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=10),
    }
    
    rule2_id = str(uuid.uuid4())
    store["validation_rules"][rule2_id] = {
        "id": rule2_id,
        "name": "Amount Range Check",
        "description": "Validates total amount is within acceptable range",
        "rule_type": "range",
        "field_name": "total_amount",
        "rule_definition": {"min": 0, "max": 1000000},
        "error_message": "Amount must be between 0 and 1,000,000",
        "priority": 20,
        "is_active": True,
        "created_at": now - timedelta(days=38),
        "updated_at": now - timedelta(days=8),
    }
    
    rule3_id = str(uuid.uuid4())
    store["validation_rules"][rule3_id] = {
        "id": rule3_id,
        "name": "Required Date Field",
        "description": "Ensures date field is present and valid",
        "rule_type": "required",
        "field_name": "effective_date",
        "rule_definition": {"format": "YYYY-MM-DD"},
        "error_message": "Effective date is required",
        "priority": 5,
        "is_active": True,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create Validation Results
    result1_id = str(uuid.uuid4())
    store["validation_results"][result1_id] = {
        "id": result1_id,
        "extracted_data_id": data1_id,
        "rule_id": rule1_id,
        "is_valid": True,
        "error_message": None,
        "validated_value": "INV-2024-001",
        "created_at": now - timedelta(days=4),
    }
    
    result2_id = str(uuid.uuid4())
    store["validation_results"][result2_id] = {
        "id": result2_id,
        "extracted_data_id": data2_id,
        "rule_id": rule2_id,
        "is_valid": True,
        "error_message": None,
        "validated_value": "2450.00",
        "created_at": now - timedelta(days=4),
    }
    
    result3_id = str(uuid.uuid4())
    store["validation_results"][result3_id] = {
        "id": result3_id,
        "extracted_data_id": data3_id,
        "rule_id": rule3_id,
        "is_valid": True,
        "error_message": None,
        "validated_value": "2024-04-01",
        "created_at": now - timedelta(days=2),
    }
    
    # Create Workflows
    wf1_id = str(uuid.uuid4())
    store["workflows"][wf1_id] = {
        "id": wf1_id,
        "name": "Invoice Processing Pipeline",
        "description": "Complete workflow for invoice extraction and validation",
        "trigger_type": "on_extraction",
        "trigger_config": {"document_types": ["invoice", "receipt"]},
        "steps": [
            {"step_order": 1, "step_type": "extract", "action": "ocr_extraction", "config": {"agent_id": agent1_id}, "on_failure": "stop"},
            {"step_order": 2, "step_type": "validate", "action": "run_validation_rules", "config": {"rule_set": "invoice"}, "on_failure": "continue"},
            {"step_order": 3, "step_type": "load", "action": "send_to_erp", "config": {"integration_id": int2_id}, "on_failure": "retry"},
        ],
        "status": "active",
        "last_run_at": now - timedelta(hours=6),
        "run_count": 47,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=6),
    }
    
    wf2_id = str(uuid.uuid4())
    store["workflows"][wf2_id] = {
        "id": wf2_id,
        "name": "Contract Review Workflow",
        "description": "Automated contract analysis and review notification",
        "trigger_type": "manual",
        "trigger_config": None,
        "steps": [
            {"step_order": 1, "step_type": "extract", "action": "ai_contract_analysis", "config": {"agent_id": agent2_id}, "on_failure": "stop"},
            {"step_order": 2, "step_type": "validate", "action": "check_required_clauses", "config": {}, "on_failure": "stop"},
            {"step_order": 3, "step_type": "notify", "action": "send_review_notification", "config": {"recipients": ["legal@company.com"]}, "on_failure": "continue"},
        ],
        "status": "active",
        "last_run_at": now - timedelta(days=2),
        "run_count": 12,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }
    
    wf3_id = str(uuid.uuid4())
    store["workflows"][wf3_id] = {
        "id": wf3_id,
        "name": "Daily Report Processing",
        "description": "Scheduled processing of daily report documents",
        "trigger_type": "scheduled",
        "trigger_config": {"cron": "0 8 * * *", "timezone": "America/New_York"},
        "steps": [
            {"step_order": 1, "step_type": "extract", "action": "batch_extraction", "config": {"document_type": "report"}, "on_failure": "continue"},
            {"step_order": 2, "step_type": "transform", "action": "normalize_data", "config": {}, "on_failure": "stop"},
            {"step_order": 3, "step_type": "load", "action": "archive_to_storage", "config": {"integration_id": int1_id}, "on_failure": "retry"},
        ],
        "status": "draft",
        "last_run_at": None,
        "run_count": 0,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create Workflow Executions
    exec1_id = str(uuid.uuid4())
    store["workflow_executions"][exec1_id] = {
        "id": exec1_id,
        "workflow_id": wf1_id,
        "status": "completed",
        "current_step": 3,
        "total_steps": 3,
        "input_parameters": {"document_ids": [doc1_id]},
        "output_data": {"records_processed": 1, "validation_passed": True},
        "error_message": None,
        "started_at": now - timedelta(days=4, hours=23),
        "completed_at": now - timedelta(days=4, hours=22),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=4, hours=22),
    }
    
    exec2_id = str(uuid.uuid4())
    store["workflow_executions"][exec2_id] = {
        "id": exec2_id,
        "workflow_id": wf2_id,
        "status": "completed",
        "current_step": 3,
        "total_steps": 3,
        "input_parameters": {"document_ids": [doc2_id]},
        "output_data": {"analysis_score": 0.89, "clauses_found": 12},
        "error_message": None,
        "started_at": now - timedelta(days=2, hours=12),
        "completed_at": now - timedelta(days=2, hours=11),
        "created_at": now - timedelta(days=2, hours=13),
        "updated_at": now - timedelta(days=2, hours=11),
    }
    
    # Create Activities
    log_activity(
        store,
        activity_type="document_uploaded",
        entity_type="document",
        entity_id=doc4_id,
        entity_name="quarterly_report_q1_2024.pdf",
        description="Document 'quarterly_report_q1_2024.pdf' uploaded",
    )
    
    log_activity(
        store,
        activity_type="extraction_started",
        entity_type="extraction_job",
        entity_id=job3_id,
        entity_name="receipt_travel_march.jpg",
        description="Extraction started for document 'receipt_travel_march.jpg'",
    )
    
    log_activity(
        store,
        activity_type="extraction_completed",
        entity_type="extraction_job",
        entity_id=job2_id,
        entity_name="contract_techstart_2024.pdf",
        description="Extraction completed for document 'contract_techstart_2024.pdf'",
    )
    
    log_activity(
        store,
        activity_type="validation_completed",
        entity_type="document",
        entity_id=doc1_id,
        entity_name="invoice_2024_001.pdf",
        description="Validation completed for document 'invoice_2024_001.pdf'",
    )
    
    log_activity(
        store,
        activity_type="workflow_executed",
        entity_type="workflow",
        entity_id=wf1_id,
        entity_name="Invoice Processing Pipeline",
        description="Workflow 'Invoice Processing Pipeline' executed",
    )