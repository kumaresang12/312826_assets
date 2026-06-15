import uuid
import json
from datetime import datetime
from typing import Any, Optional, List, Union
from fastapi import UploadFile

from src.schemas import (
    DocumentUpdateRequest,
    ExtractionConfigCreateRequest, ExtractionConfigUpdateRequest,
    ValidationRuleCreateRequest, ValidationRuleUpdateRequest,
    PipelineCreateRequest, PipelineUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    IntegrationCreateRequest, IntegrationUpdateRequest,
    WorkflowCreateRequest, WorkflowUpdateRequest,
)
from src.database import get_store


# Document Functions
async def upload_document(
    store: dict[str, Any],
    file: UploadFile,
    document_type: Optional[str],
    pipeline_config_id: Optional[str],
    metadata: Optional[str]
) -> dict:
    if pipeline_config_id and pipeline_config_id not in store["pipelines"]:
        pipeline_config_id = None
    
    parsed_metadata = {}
    if metadata:
        try:
            parsed_metadata = json.loads(metadata)
        except json.JSONDecodeError:
            parsed_metadata = {}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    content = await file.read()
    file_size = len(content)
    
    record = {
        "id": record_id,
        "filename": file.filename or "unknown",
        "original_filename": file.filename or "unknown",
        "file_path": f"/uploads/{record_id}/{file.filename}",
        "file_size": file_size,
        "mime_type": file.content_type or "application/octet-stream",
        "document_type": document_type or "other",
        "status": "pending",
        "metadata": parsed_metadata,
        "extracted_data": None,
        "extraction_confidence": None,
        "validation_errors": None,
        "pipeline_config_id": pipeline_config_id,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    
    _add_activity(store, "document_uploaded", "document", record_id, record["filename"], "success", f"Document {record['filename']} uploaded")
    
    return record


def list_documents(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    document_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["documents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("filename", "")).lower() or 
                 search_lower in str(i.get("original_filename", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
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
    
    del store["documents"][document_id]
    
    jobs_to_delete = [jid for jid, j in store["extraction_jobs"].items() if j.get("document_id") == document_id]
    for jid in jobs_to_delete:
        del store["extraction_jobs"][jid]
    
    jobs_to_delete = [jid for jid, j in store["validation_jobs"].items() if j.get("document_id") == document_id]
    for jid in jobs_to_delete:
        del store["validation_jobs"][jid]
    
    return True


def trigger_extraction(
    store: dict[str, Any],
    document_id: str,
    extraction_config_id: Optional[str],
    force_reprocess: bool
) -> Union[dict, str, None]:
    document = store["documents"].get(document_id)
    if not document:
        return None
    
    if document["status"] not in ("pending", "extracted", "failed") and not force_reprocess:
        return "Document cannot be extracted in current status"
    
    document["status"] = "processing"
    document["updated_at"] = datetime.utcnow()
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    job = {
        "id": job_id,
        "document_id": document_id,
        "status": "completed",
        "started_at": now,
        "completed_at": now,
        "error_message": None,
        "created_at": now,
    }
    store["extraction_jobs"][job_id] = job
    
    document["status"] = "extracted"
    document["extracted_data"] = {
        "vendor": "Sample Vendor Inc.",
        "invoice_number": "INV-2024-001",
        "amount": 1500.00,
        "date": "2024-01-15"
    }
    document["extraction_confidence"] = 0.95
    document["updated_at"] = datetime.utcnow()
    
    _add_activity(store, "extraction_completed", "document", document_id, document["filename"], "success", "Extraction completed successfully")
    
    return job


def trigger_validation(
    store: dict[str, Any],
    document_id: str,
    validation_rule_ids: Optional[List[str]]
) -> Union[dict, str, None]:
    document = store["documents"].get(document_id)
    if not document:
        return None
    
    if not document.get("extracted_data"):
        return "Document must have extracted data before validation"
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    rules = list(store["validation_rules"].values())
    if validation_rule_ids:
        rules = [r for r in rules if r["id"] in validation_rule_ids]
    
    validation_results = []
    for rule in rules:
        validation_results.append({
            "rule_id": rule["id"],
            "rule_name": rule["name"],
            "field_path": rule["field_path"],
            "passed": True,
            "severity": rule["severity"],
            "message": "Validation passed"
        })
    
    job = {
        "id": job_id,
        "document_id": document_id,
        "status": "completed",
        "validation_results": validation_results,
        "started_at": now,
        "completed_at": now,
        "created_at": now,
    }
    store["validation_jobs"][job_id] = job
    
    document["status"] = "validated"
    document["validation_errors"] = []
    document["updated_at"] = datetime.utcnow()
    
    _add_activity(store, "validation_completed", "document", document_id, document["filename"], "success", "Validation completed successfully")
    
    return job


# Extraction Config Functions
def list_extraction_configs(
    store: dict[str, Any],
    search: Optional[str] = None,
    document_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["extraction_configs"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_extraction_config(store: dict[str, Any], data: ExtractionConfigCreateRequest) -> Union[dict, str]:
    if data.agent_id and data.agent_id not in store["agents"]:
        return "Agent not found"
    
    for existing in store["extraction_configs"].values():
        if existing["name"] == data.name:
            return "Extraction config with this name already exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "extraction_fields": [f.model_dump() if hasattr(f, 'model_dump') else f for f in data.extraction_fields],
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["extraction_configs"][record_id] = record
    return record


def get_extraction_config(store: dict[str, Any], config_id: str) -> Optional[dict]:
    return store["extraction_configs"].get(config_id)


def update_extraction_config(store: dict[str, Any], config_id: str, data: ExtractionConfigUpdateRequest) -> Optional[dict]:
    record = store["extraction_configs"].get(config_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "extraction_fields" and value is not None:
            record[field] = [f.model_dump() if hasattr(f, 'model_dump') else f for f in value]
        else:
            record[field] = value
    
    record["version"] = record.get("version", 1) + 1
    record["updated_at"] = datetime.utcnow()
    return record


def delete_extraction_config(store: dict[str, Any], config_id: str) -> bool:
    if config_id not in store["extraction_configs"]:
        return False
    del store["extraction_configs"][config_id]
    return True


# Validation Rule Functions
def list_validation_rules(
    store: dict[str, Any],
    search: Optional[str] = None,
    rule_type: Optional[str] = None,
    severity: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["validation_rules"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if rule_type:
        items = [i for i in items if i.get("rule_type") == rule_type]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_validation_rule(store: dict[str, Any], data: ValidationRuleCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["validation_rules"][record_id] = record
    return record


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
    del store["validation_rules"][rule_id]
    return True


# Pipeline Functions
def list_pipelines(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["pipelines"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_pipeline(store: dict[str, Any], data: PipelineCreateRequest) -> Union[dict, str]:
    for step in data.steps:
        step_data = step.model_dump() if hasattr(step, 'model_dump') else step
        if step_data.get("agent_id") and step_data["agent_id"] not in store["agents"]:
            return f"Agent {step_data['agent_id']} not found"
    
    for existing in store["pipelines"].values():
        if existing["name"] == data.name:
            return "Pipeline with this name already exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "steps": [s.model_dump() if hasattr(s, 'model_dump') else s for s in data.steps],
        "execution_count": 0,
        "last_executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["pipelines"][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store["pipelines"].get(pipeline_id)


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdateRequest) -> Union[dict, str, None]:
    record = store["pipelines"].get(pipeline_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "steps" in update_data and update_data["steps"]:
        for step in update_data["steps"]:
            step_data = step.model_dump() if hasattr(step, 'model_dump') else step
            if step_data.get("agent_id") and step_data["agent_id"] not in store["agents"]:
                return f"Agent {step_data['agent_id']} not found"
    
    for field, value in update_data.items():
        if field == "steps" and value is not None:
            record[field] = [s.model_dump() if hasattr(s, 'model_dump') else s for s in value]
        else:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store["pipelines"]:
        return False
    
    for workflow in store["workflows"].values():
        if workflow.get("pipeline_id") == pipeline_id and workflow.get("status") == "active":
            return False
    
    execs_to_delete = [eid for eid, e in store["pipeline_executions"].items() if e.get("pipeline_id") == pipeline_id]
    for eid in execs_to_delete:
        del store["pipeline_executions"][eid]
    
    del store["pipelines"][pipeline_id]
    return True


def execute_pipeline(
    store: dict[str, Any],
    pipeline_id: str,
    document_id: str,
    parameters: Optional[dict[str, Any]]
) -> Union[dict, str, None]:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return None
    
    document = store["documents"].get(document_id)
    if not document:
        return None
    
    if pipeline.get("status") != "active":
        return "Pipeline must be active to execute"
    
    exec_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    step_results = []
    for step in pipeline.get("steps", []):
        step_data = step if isinstance(step, dict) else step.model_dump()
        step_results.append({
            "step_order": step_data["step_order"],
            "step_type": step_data["step_type"],
            "status": "completed",
            "output": {},
            "error_message": None,
            "started_at": now,
            "completed_at": now,
            "duration_ms": 100
        })
    
    execution = {
        "id": exec_id,
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline["name"],
        "document_id": document_id,
        "document_filename": document["filename"],
        "status": "completed",
        "current_step": len(step_results),
        "total_steps": len(step_results),
        "parameters": parameters or pipeline.get("default_parameters", {}),
        "step_results": step_results,
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "duration_ms": 500,
        "created_at": now,
    }
    store["pipeline_executions"][exec_id] = execution
    
    pipeline["execution_count"] = pipeline.get("execution_count", 0) + 1
    pipeline["last_executed_at"] = now
    pipeline["updated_at"] = now
    
    _add_activity(store, "pipeline_executed", "pipeline", pipeline_id, pipeline["name"], "success", f"Pipeline {pipeline['name']} executed successfully")
    
    return execution


# Execution Functions
def list_executions(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    document_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["pipeline_executions"].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["pipeline_executions"].get(execution_id)


def cancel_execution(store: dict[str, Any], execution_id: str) -> Union[dict, str, None]:
    execution = store["pipeline_executions"].get(execution_id)
    if not execution:
        return None
    
    if execution["status"] not in ("pending", "running"):
        return "Only pending or running executions can be cancelled"
    
    execution["status"] = "cancelled"
    execution["completed_at"] = datetime.utcnow()
    return execution


def retry_execution(store: dict[str, Any], execution_id: str) -> Union[dict, str, None]:
    execution = store["pipeline_executions"].get(execution_id)
    if not execution:
        return None
    
    if execution["status"] != "failed":
        return "Only failed executions can be retried"
    
    return execute_pipeline(
        store,
        execution["pipeline_id"],
        execution["document_id"],
        execution.get("parameters")
    )


# Agent Functions
def list_agents(
    store: dict[str, Any],
    search: Optional[str] = None,
    agent_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "health_status": "unknown",
        "last_health_check": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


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


def delete_agent(store: dict[str, Any], agent_id: str) -> Union[bool, str, None]:
    if agent_id not in store["agents"]:
        return None
    
    for pipeline in store["pipelines"].values():
        if pipeline.get("status") == "active":
            for step in pipeline.get("steps", []):
                step_data = step if isinstance(step, dict) else step.model_dump()
                if step_data.get("agent_id") == agent_id:
                    return "Agent is referenced by active pipelines"
    
    for config in store["extraction_configs"].values():
        if config.get("agent_id") == agent_id:
            return "Agent is referenced by extraction configs"
    
    del store["agents"][agent_id]
    return True


# Integration Functions
def list_integrations(
    store: dict[str, Any],
    search: Optional[str] = None,
    integration_type: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["integrations"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if integration_type:
        items = [i for i in items if i.get("integration_type") == integration_type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_integration(store: dict[str, Any], data: IntegrationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "integration_type": data.integration_type,
        "connection_config": data.connection_config,
        "auth_type": data.auth_type,
        "is_active": data.is_active,
        "connection_status": "unknown",
        "last_connected_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["integrations"][record_id] = record
    return record


def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store["integrations"].get(integration_id)


def update_integration(store: dict[str, Any], integration_id: str, data: IntegrationUpdateRequest) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("auth_credentials", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_integration(store: dict[str, Any], integration_id: str) -> Union[bool, str, None]:
    if integration_id not in store["integrations"]:
        return None
    
    for workflow in store["workflows"].values():
        if workflow.get("integration_id") == integration_id and workflow.get("status") == "active":
            return "Integration is referenced by active workflows"
    
    del store["integrations"][integration_id]
    return True


def test_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    integration = store["integrations"].get(integration_id)
    if not integration:
        return None
    
    now = datetime.utcnow()
    integration["connection_status"] = "connected"
    integration["last_connected_at"] = now
    integration["updated_at"] = now
    
    _add_activity(store, "integration_connected", "integration", integration_id, integration["name"], "success", f"Integration {integration['name']} connected successfully")
    
    return {
        "success": True,
        "message": "Connection test successful",
        "latency_ms": 150,
        "tested_at": now.isoformat() + "Z"
    }


# Workflow Functions
def list_workflows(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    trigger_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["workflows"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if trigger_type:
        items = [i for i in items if i.get("trigger_type") == trigger_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def create_workflow(store: dict[str, Any], data: WorkflowCreateRequest) -> Union[dict, str]:
    pipeline = store["pipelines"].get(data.pipeline_id)
    if not pipeline:
        return "Pipeline not found"
    
    if data.integration_id and data.integration_id not in store["integrations"]:
        return "Integration not found"
    
    for existing in store["workflows"].values():
        if existing["name"] == data.name:
            return "Workflow with this name already exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    integration = store["integrations"].get(data.integration_id) if data.integration_id else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "pipeline_name": pipeline["name"],
        "integration_name": integration["name"] if integration else None,
        "run_count": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    return record


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdateRequest) -> Union[dict, str, None]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "pipeline_id" in update_data:
        pipeline = store["pipelines"].get(update_data["pipeline_id"])
        if not pipeline:
            return "Pipeline not found"
        record["pipeline_name"] = pipeline["name"]
    
    if "integration_id" in update_data:
        if update_data["integration_id"]:
            integration = store["integrations"].get(update_data["integration_id"])
            if not integration:
                return "Integration not found"
            record["integration_name"] = integration["name"]
        else:
            record["integration_name"] = None
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    
    runs_to_delete = [rid for rid, r in store["workflow_runs"].items() if r.get("workflow_id") == workflow_id]
    for rid in runs_to_delete:
        del store["workflow_runs"][rid]
    
    del store["workflows"][workflow_id]
    return True


def trigger_workflow(
    store: dict[str, Any],
    workflow_id: str,
    input_data: Optional[dict[str, Any]]
) -> Union[dict, str, None]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None
    
    if workflow.get("status") != "active":
        return "Workflow must be active to trigger"
    
    run_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    run = {
        "id": run_id,
        "workflow_id": workflow_id,
        "workflow_name": workflow["name"],
        "execution_id": None,
        "status": "completed",
        "trigger_source": "manual",
        "input_data": input_data or {},
        "output_data": {"result": "success"},
        "entry_result": {"entries_created": 1},
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "duration_ms": 250,
        "created_at": now,
    }
    store["workflow_runs"][run_id] = run
    
    workflow["run_count"] = workflow.get("run_count", 0) + 1
    workflow["last_run_at"] = now
    workflow["updated_at"] = now
    
    _add_activity(store, "workflow_triggered", "workflow", workflow_id, workflow["name"], "success", f"Workflow {workflow['name']} triggered successfully")
    
    return run


# Workflow Run Functions
def list_workflow_runs(
    store: dict[str, Any],
    workflow_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["workflow_runs"].values())
    
    if workflow_id:
        items = [i for i in items if i.get("workflow_id") == workflow_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_workflow_run(store: dict[str, Any], run_id: str) -> Optional[dict]:
    return store["workflow_runs"].get(run_id)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], period: str) -> dict:
    documents = list(store["documents"].values())
    executions = list(store["pipeline_executions"].values())
    pipelines = list(store["pipelines"].values())
    workflows = list(store["workflows"].values())
    agents = list(store["agents"].values())
    integrations = list(store["integrations"].values())
    
    documents_by_type = {}
    for doc in documents:
        doc_type = doc.get("document_type", "other")
        documents_by_type[doc_type] = documents_by_type.get(doc_type, 0) + 1
    
    executions_by_status = {}
    for exc in executions:
        status = exc.get("status", "unknown")
        executions_by_status[status] = executions_by_status.get(status, 0) + 1
    
    durations = [e.get("duration_ms", 0) for e in executions if e.get("duration_ms")]
    avg_processing_time = int(sum(durations) / len(durations)) if durations else 0
    
    return {
        "total_documents": len(documents),
        "documents_processed": len([d for d in documents if d.get("status") in ("extracted", "validated")]),
        "documents_pending": len([d for d in documents if d.get("status") == "pending"]),
        "documents_failed": len([d for d in documents if d.get("status") == "failed"]),
        "total_executions": len(executions),
        "successful_executions": len([e for e in executions if e.get("status") == "completed"]),
        "failed_executions": len([e for e in executions if e.get("status") == "failed"]),
        "average_processing_time_ms": avg_processing_time,
        "active_pipelines": len([p for p in pipelines if p.get("status") == "active"]),
        "active_workflows": len([w for w in workflows if w.get("status") == "active"]),
        "active_agents": len([a for a in agents if a.get("is_active")]),
        "active_integrations": len([i for i in integrations if i.get("is_active")]),
        "documents_by_type": documents_by_type,
        "executions_by_status": executions_by_status,
        "period": period
    }


def get_recent_activity(store: dict[str, Any], limit: int) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("occurred_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def _add_activity(
    store: dict[str, Any],
    activity_type: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
    status: str,
    message: str
) -> None:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    activity = {
        "id": activity_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "status": status,
        "message": message,
        "metadata": None,
        "occurred_at": now,
    }
    store["activities"][activity_id] = activity


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["agents"]:
        return
    
    now = datetime.utcnow()
    
    # Create Agents
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Invoice Extractor Agent",
        "description": "AI agent specialized in extracting data from invoices",
        "agent_type": "extractor",
        "runtime": "python",
        "version": "1.2.0",
        "configuration_schema": {"type": "object", "properties": {"model": {"type": "string"}}},
        "default_configuration": {"model": "gpt-4"},
        "capabilities": ["invoice_parsing", "ocr", "table_extraction"],
        "is_active": True,
        "health_status": "healthy",
        "last_health_check": now,
        "created_at": now,
        "updated_at": now,
    }
    
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Data Validator Agent",
        "description": "Validates extracted data against business rules",
        "agent_type": "validator",
        "runtime": "python",
        "version": "1.0.0",
        "configuration_schema": {},
        "default_configuration": {},
        "capabilities": ["schema_validation", "business_rules"],
        "is_active": True,
        "health_status": "healthy",
        "last_health_check": now,
        "created_at": now,
        "updated_at": now,
    }
    
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "ERP Entry Agent",
        "description": "Automatically creates entries in ERP systems",
        "agent_type": "entry",
        "runtime": "nodejs",
        "version": "2.1.0",
        "configuration_schema": {},
        "default_configuration": {},
        "capabilities": ["sap_integration", "oracle_integration"],
        "is_active": True,
        "health_status": "healthy",
        "last_health_check": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Extraction Configs
    config1_id = str(uuid.uuid4())
    store["extraction_configs"][config1_id] = {
        "id": config1_id,
        "name": "Standard Invoice Extraction",
        "description": "Configuration for extracting standard invoice fields",
        "document_type": "invoice",
        "extraction_fields": [
            {"field_name": "vendor_name", "field_type": "string", "required": True, "description": "Name of the vendor", "extraction_hints": ["From:", "Vendor:"], "default_value": None},
            {"field_name": "invoice_number", "field_type": "string", "required": True, "description": "Invoice number", "extraction_hints": ["Invoice #", "Inv No"], "default_value": None},
            {"field_name": "total_amount", "field_type": "number", "required": True, "description": "Total invoice amount", "extraction_hints": ["Total:", "Amount Due:"], "default_value": None},
            {"field_name": "invoice_date", "field_type": "date", "required": True, "description": "Date of invoice", "extraction_hints": ["Date:", "Invoice Date:"], "default_value": None},
        ],
        "agent_id": agent1_id,
        "preprocessing_steps": ["deskew", "denoise"],
        "postprocessing_steps": ["normalize_dates", "validate_amounts"],
        "is_active": True,
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    config2_id = str(uuid.uuid4())
    store["extraction_configs"][config2_id] = {
        "id": config2_id,
        "name": "Receipt Extraction Config",
        "description": "Configuration for extracting receipt data",
        "document_type": "receipt",
        "extraction_fields": [
            {"field_name": "store_name", "field_type": "string", "required": True, "description": "Store name", "extraction_hints": [], "default_value": None},
            {"field_name": "total", "field_type": "number", "required": True, "description": "Total amount", "extraction_hints": [], "default_value": None},
        ],
        "agent_id": agent1_id,
        "preprocessing_steps": ["enhance_contrast"],
        "postprocessing_steps": [],
        "is_active": True,
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Validation Rules
    rule1_id = str(uuid.uuid4())
    store["validation_rules"][rule1_id] = {
        "id": rule1_id,
        "name": "Required Invoice Number",
        "description": "Validates that invoice number is present",
        "rule_type": "required",
        "field_path": "invoice_number",
        "rule_config": {},
        "error_message": "Invoice number is required",
        "severity": "error",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule2_id = str(uuid.uuid4())
    store["validation_rules"][rule2_id] = {
        "id": rule2_id,
        "name": "Amount Range Check",
        "description": "Validates that amount is within acceptable range",
        "rule_type": "range",
        "field_path": "total_amount",
        "rule_config": {"min": 0, "max": 1000000},
        "error_message": "Amount must be between 0 and 1,000,000",
        "severity": "error",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    rule3_id = str(uuid.uuid4())
    store["validation_rules"][rule3_id] = {
        "id": rule3_id,
        "name": "Invoice Number Format",
        "description": "Validates invoice number format",
        "rule_type": "regex",
        "field_path": "invoice_number",
        "rule_config": {"pattern": "^[A-Z]{2,3}-\\d{4,8}$"},
        "error_message": "Invoice number must match format XX-NNNN",
        "severity": "warning",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Pipelines
    pipeline1_id = str(uuid.uuid4())
    store["pipelines"][pipeline1_id] = {
        "id": pipeline1_id,
        "name": "Invoice Processing Pipeline",
        "description": "Complete pipeline for processing invoice documents",
        "status": "active",
        "steps": [
            {"step_order": 1, "step_type": "extraction", "agent_id": agent1_id, "config_id": config1_id, "parameters": {}, "on_failure": "stop", "retry_count": 2},
            {"step_order": 2, "step_type": "validation", "agent_id": agent2_id, "config_id": None, "parameters": {}, "on_failure": "skip", "retry_count": 0},
            {"step_order": 3, "step_type": "entry", "agent_id": agent3_id, "config_id": None, "parameters": {}, "on_failure": "stop", "retry_count": 1},
        ],
        "default_parameters": {"auto_approve": False},
        "execution_count": 15,
        "last_executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    pipeline2_id = str(uuid.uuid4())
    store["pipelines"][pipeline2_id] = {
        "id": pipeline2_id,
        "name": "Receipt Quick Process",
        "description": "Simplified pipeline for receipt processing",
        "status": "active",
        "steps": [
            {"step_order": 1, "step_type": "extraction", "agent_id": agent1_id, "config_id": config2_id, "parameters": {}, "on_failure": "stop", "retry_count": 1},
        ],
        "default_parameters": {},
        "execution_count": 8,
        "last_executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Integrations
    integration1_id = str(uuid.uuid4())
    store["integrations"][integration1_id] = {
        "id": integration1_id,
        "name": "SAP S/4HANA",
        "description": "Integration with SAP S/4HANA ERP system",
        "integration_type": "erp",
        "connection_config": {"host": "sap.example.com", "port": 443, "client": "100"},
        "auth_type": "oauth2",
        "is_active": True,
        "connection_status": "connected",
        "last_connected_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    integration2_id = str(uuid.uuid4())
    store["integrations"][integration2_id] = {
        "id": integration2_id,
        "name": "AWS S3 Document Storage",
        "description": "Cloud storage for processed documents",
        "integration_type": "file_storage",
        "connection_config": {"bucket": "processed-documents", "region": "us-east-1"},
        "auth_type": "api_key",
        "is_active": True,
        "connection_status": "connected",
        "last_connected_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Workflows
    workflow1_id = str(uuid.uuid4())
    store["workflows"][workflow1_id] = {
        "id": workflow1_id,
        "name": "Automated Invoice Entry",
        "description": "Automatically processes and enters invoices into SAP",
        "status": "active",
        "trigger_type": "event",
        "trigger_config": {"event": "document_uploaded", "document_type": "invoice"},
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Invoice Processing Pipeline",
        "integration_id": integration1_id,
        "integration_name": "SAP S/4HANA",
        "entry_mapping": {"vendor_name": "LIFNR", "invoice_number": "BELNR", "total_amount": "WRBTR"},
        "run_count": 42,
        "last_run_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    workflow2_id = str(uuid.uuid4())
    store["workflows"][workflow2_id] = {
        "id": workflow2_id,
        "name": "Daily Receipt Processing",
        "description": "Scheduled workflow for daily receipt processing",
        "status": "active",
        "trigger_type": "scheduled",
        "trigger_config": {"cron": "0 6 * * *"},
        "pipeline_id": pipeline2_id,
        "pipeline_name": "Receipt Quick Process",
        "integration_id": integration2_id,
        "integration_name": "AWS S3 Document Storage",
        "entry_mapping": {},
        "run_count": 7,
        "last_run_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Documents
    doc1_id = str(uuid.uuid4())
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "filename": "invoice_acme_2024_001.pdf",
        "original_filename": "invoice_acme_2024_001.pdf",
        "file_path": f"/uploads/{doc1_id}/invoice_acme_2024_001.pdf",
        "file_size": 245678,
        "mime_type": "application/pdf",
        "document_type": "invoice",
        "status": "validated",
        "metadata": {"source": "email", "sender": "accounting@acme.com"},
        "extracted_data": {"vendor_name": "ACME Corp", "invoice_number": "INV-2024-001", "total_amount": 15750.00, "invoice_date": "2024-01-15"},
        "extraction_confidence": 0.98,
        "validation_errors": [],
        "pipeline_config_id": pipeline1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    doc2_id = str(uuid.uuid4())
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "filename": "receipt_office_supplies.jpg",
        "original_filename": "receipt_office_supplies.jpg",
        "file_path": f"/uploads/{doc2_id}/receipt_office_supplies.jpg",
        "file_size": 128900,
        "mime_type": "image/jpeg",
        "document_type": "receipt",
        "status": "extracted",
        "metadata": {"source": "mobile_upload"},
        "extracted_data": {"store_name": "Office Depot", "total": 89.99},
        "extraction_confidence": 0.92,
        "validation_errors": None,
        "pipeline_config_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    doc3_id = str(uuid.uuid4())
    store["documents"][doc3_id] = {
        "id": doc3_id,
        "filename": "contract_vendor_2024.pdf",
        "original_filename": "contract_vendor_2024.pdf",
        "file_path": f"/uploads/{doc3_id}/contract_vendor_2024.pdf",
        "file_size": 1024567,
        "mime_type": "application/pdf",
        "document_type": "contract",
        "status": "pending",
        "metadata": {},
        "extracted_data": None,
        "extraction_confidence": None,
        "validation_errors": None,
        "pipeline_config_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Pipeline Executions
    exec1_id = str(uuid.uuid4())
    store["pipeline_executions"][exec1_id] = {
        "id": exec1_id,
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Invoice Processing Pipeline",
        "document_id": doc1_id,
        "document_filename": "invoice_acme_2024_001.pdf",
        "status": "completed",
        "current_step": 3,
        "total_steps": 3,
        "parameters": {"auto_approve": False},
        "step_results": [
            {"step_order": 1, "step_type": "extraction", "status": "completed", "output": {}, "error_message": None, "started_at": now, "completed_at": now, "duration_ms": 2500},
            {"step_order": 2, "step_type": "validation", "status": "completed", "output": {}, "error_message": None, "started_at": now, "completed_at": now, "duration_ms": 500},
            {"step_order": 3, "step_type": "entry", "status": "completed", "output": {"entry_id": "SAP-12345"}, "error_message": None, "started_at": now, "completed_at": now, "duration_ms": 1500},
        ],
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "duration_ms": 4500,
        "created_at": now,
    }
    
    # Create Workflow Runs
    run1_id = str(uuid.uuid4())
    store["workflow_runs"][run1_id] = {
        "id": run1_id,
        "workflow_id": workflow1_id,
        "workflow_name": "Automated Invoice Entry",
        "execution_id": exec1_id,
        "status": "completed",
        "trigger_source": "event",
        "input_data": {"document_id": doc1_id},
        "output_data": {"entries_created": 1},
        "entry_result": {"sap_document_number": "5000001234"},
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "duration_ms": 5000,
        "created_at": now,
    }
    
    # Create Activities
    _add_activity(store, "document_uploaded", "document", doc1_id, "invoice_acme_2024_001.pdf", "success", "Document uploaded successfully")
    _add_activity(store, "extraction_completed", "document", doc1_id, "invoice_acme_2024_001.pdf", "success", "Extraction completed with 98% confidence")
    _add_activity(store, "validation_completed", "document", doc1_id, "invoice_acme_2024_001.pdf", "success", "All validation rules passed")
    _add_activity(store, "pipeline_executed", "pipeline", pipeline1_id, "Invoice Processing Pipeline", "success", "Pipeline executed successfully")
    _add_activity(store, "workflow_triggered", "workflow", workflow1_id, "Automated Invoice Entry", "success", "Workflow completed successfully")