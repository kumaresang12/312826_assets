import uuid
import base64
import time
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    DocumentCreateRequest, DocumentUpdateRequest, ExtractionUpdateRequest,
    ValidateExtractionRequest, ValidationRuleCreateRequest, ValidationRuleUpdateRequest,
    PipelineCreateRequest, PipelineUpdateRequest, ProcessDocumentRequest,
    AgentCreateRequest, AgentUpdateRequest, AgentTestRequest,
    IntegrationCreateRequest, IntegrationUpdateRequest,
    WorkflowCreateRequest, WorkflowUpdateRequest, WorkflowExecuteRequest,
    ConfigurationTemplateCreateRequest, ConfigurationTemplateUpdateRequest,
)


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def _detect_mime_type(filename: str) -> str:
    ext = filename.lower().split('.')[-1] if '.' in filename else ''
    mime_map = {
        'pdf': 'application/pdf',
        'png': 'image/png',
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'gif': 'image/gif',
        'tiff': 'image/tiff',
        'doc': 'application/msword',
        'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls': 'application/vnd.ms-excel',
        'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'txt': 'text/plain',
    }
    return mime_map.get(ext, 'application/octet-stream')


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    try:
        content_bytes = base64.b64decode(data.content_base64)
        file_size = len(content_bytes)
    except Exception:
        file_size = len(data.content_base64)
    
    record = {
        "id": record_id,
        "filename": data.filename,
        "document_type": data.document_type,
        "source": data.source or "upload",
        "status": "pending",
        "file_size_bytes": file_size,
        "mime_type": _detect_mime_type(data.filename),
        "metadata": data.metadata,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    _add_activity(store, "document_uploaded", "document", record_id, data.filename, "pending", f"Document {data.filename} uploaded")
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def get_documents(store: dict[str, Any], search: str = None, status: str = None,
                  document_type: str = None, source: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("filename", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    if source:
        items = [i for i in items if i.get("source") == source]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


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
    store["extractions"] = {k: v for k, v in store["extractions"].items() if v.get("document_id") != document_id}
    store["pipeline_executions"] = {k: v for k, v in store["pipeline_executions"].items() if v.get("document_id") != document_id}
    return True


def process_document(store: dict[str, Any], document_id: str, data: Optional[ProcessDocumentRequest]) -> Optional[dict]:
    doc = store["documents"].get(document_id)
    if not doc:
        return None
    
    pipeline_id = data.pipeline_id if data else None
    priority = data.priority if data else "normal"
    
    if pipeline_id:
        pipeline = store["pipelines"].get(pipeline_id)
    else:
        pipelines = [p for p in store["pipelines"].values() 
                    if p.get("document_type") == doc["document_type"] and p.get("is_active")]
        pipeline = pipelines[0] if pipelines else None
    
    if not pipeline:
        return None
    
    doc["status"] = "processing"
    doc["updated_at"] = datetime.utcnow()
    
    execution_id = str(uuid.uuid4())
    now = datetime.utcnow()
    steps = pipeline.get("steps", [])
    step_results = [
        {
            "step_order": s["step_order"],
            "agent_id": s["agent_id"],
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "output": None,
            "error_message": None,
        }
        for s in steps
    ]
    
    execution = {
        "id": execution_id,
        "pipeline_id": pipeline["id"],
        "document_id": document_id,
        "status": "running",
        "current_step": 1,
        "total_steps": len(steps),
        "step_results": step_results,
        "error_message": None,
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "created_at": now,
    }
    store["pipeline_executions"][execution_id] = execution
    
    for i, sr in enumerate(step_results):
        sr["status"] = "completed"
        sr["started_at"] = now
        sr["completed_at"] = now + timedelta(milliseconds=100 * (i + 1))
        sr["output"] = {"processed": True}
    
    execution["status"] = "completed"
    execution["completed_at"] = now + timedelta(seconds=1)
    execution["duration_ms"] = 1000
    
    doc["status"] = "extracted"
    doc["updated_at"] = datetime.utcnow()
    
    extraction_id = str(uuid.uuid4())
    extraction = {
        "id": extraction_id,
        "document_id": document_id,
        "pipeline_execution_id": execution_id,
        "status": "completed",
        "extracted_data": {
            "vendor_name": "Sample Vendor",
            "invoice_number": f"INV-{random.randint(1000, 9999)}",
            "total_amount": round(random.uniform(100, 10000), 2),
            "date": datetime.utcnow().strftime("%Y-%m-%d"),
        },
        "confidence_score": round(random.uniform(0.85, 0.99), 2),
        "field_confidences": {
            "vendor_name": round(random.uniform(0.9, 0.99), 2),
            "invoice_number": round(random.uniform(0.95, 0.99), 2),
            "total_amount": round(random.uniform(0.85, 0.95), 2),
            "date": round(random.uniform(0.9, 0.99), 2),
        },
        "raw_text": "Sample extracted text from document",
        "created_at": now,
        "updated_at": now,
    }
    store["extractions"][extraction_id] = extraction
    
    _add_activity(store, "pipeline_completed", "pipeline_execution", execution_id, pipeline["name"], "completed", f"Pipeline {pipeline['name']} completed for document {doc['filename']}")
    _add_activity(store, "extraction_completed", "extraction", extraction_id, doc["filename"], "completed", f"Extraction completed for {doc['filename']}")
    
    return execution


# Extraction functions
def get_extraction(store: dict[str, Any], extraction_id: str) -> Optional[dict]:
    return store["extractions"].get(extraction_id)


def get_extractions(store: dict[str, Any], document_id: str = None, status: str = None,
                    confidence_min: float = None, confidence_max: float = None,
                    sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["extractions"].values())
    
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if confidence_min is not None:
        items = [i for i in items if i.get("confidence_score", 0) >= confidence_min]
    if confidence_max is not None:
        items = [i for i in items if i.get("confidence_score", 0) <= confidence_max]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def update_extraction(store: dict[str, Any], extraction_id: str, data: ExtractionUpdateRequest) -> Optional[dict]:
    record = store["extractions"].get(extraction_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def validate_extraction(store: dict[str, Any], extraction_id: str, data: Optional[ValidateExtractionRequest]) -> dict:
    extraction = store["extractions"].get(extraction_id)
    rule_ids = data.rule_ids if data else None
    
    rules = list(store["validation_rules"].values())
    if rule_ids:
        rules = [r for r in rules if r["id"] in rule_ids]
    else:
        rules = [r for r in rules if r.get("is_active")]
    
    rules.sort(key=lambda r: r.get("priority", 50))
    
    errors = []
    warnings = []
    extracted_data = extraction.get("extracted_data", {})
    
    for rule in rules:
        field_name = rule.get("field_name")
        field_value = extracted_data.get(field_name)
        rule_type = rule.get("rule_type")
        rule_config = rule.get("rule_config", {})
        
        is_valid = True
        if rule_type == "required":
            if field_value is None or field_value == "":
                is_valid = False
        elif rule_type == "format":
            pattern = rule_config.get("pattern")
            if pattern and field_value:
                import re
                if not re.match(pattern, str(field_value)):
                    is_valid = False
        elif rule_type == "range":
            min_val = rule_config.get("min")
            max_val = rule_config.get("max")
            if field_value is not None:
                try:
                    val = float(field_value)
                    if min_val is not None and val < min_val:
                        is_valid = False
                    if max_val is not None and val > max_val:
                        is_valid = False
                except (ValueError, TypeError):
                    pass
        
        if not is_valid:
            error_item = {
                "rule_id": rule["id"],
                "rule_name": rule["name"],
                "field_name": field_name,
                "message": rule.get("error_message", "Validation failed"),
                "severity": rule.get("severity", "error"),
            }
            if rule.get("severity") == "warning":
                warnings.append(error_item)
            else:
                errors.append(error_item)
    
    result_id = str(uuid.uuid4())
    now = datetime.utcnow()
    result = {
        "id": result_id,
        "extraction_id": extraction_id,
        "is_valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "rules_executed": len(rules),
        "created_at": now,
    }
    store["validation_results"][result_id] = result
    
    doc_id = extraction.get("document_id")
    doc = store["documents"].get(doc_id)
    if doc:
        doc["status"] = "validated" if result["is_valid"] else "failed"
        doc["updated_at"] = now
    
    _add_activity(store, "validation_completed", "validation_result", result_id, f"Extraction {extraction_id[:8]}", "passed" if result["is_valid"] else "failed", f"Validation {'passed' if result['is_valid'] else 'failed'} with {len(errors)} errors")
    
    return result


# Validation Rule functions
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


def get_validation_rules(store: dict[str, Any], search: str = None, rule_type: str = None,
                         field_name: str = None, is_active: bool = None,
                         sort_by: str = "priority", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> dict:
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
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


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


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    steps_data = [s.model_dump() for s in data.steps]
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "document_type": data.document_type,
        "steps": steps_data,
        "is_active": data.is_active if data.is_active is not None else True,
        "config": data.config,
        "created_at": now,
        "updated_at": now,
    }
    store["pipelines"][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store["pipelines"].get(pipeline_id)


def get_pipelines(store: dict[str, Any], search: str = None, is_active: bool = None,
                  document_type: str = None, sort_by: str = "name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipelines"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdateRequest) -> Optional[dict]:
    record = store["pipelines"].get(pipeline_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "steps" in update_data and update_data["steps"]:
        update_data["steps"] = [s.model_dump() if hasattr(s, 'model_dump') else s for s in update_data["steps"]]
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store["pipelines"]:
        return False
    del store["pipelines"][pipeline_id]
    return True


# Pipeline Execution functions
def get_pipeline_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["pipeline_executions"].get(execution_id)


def get_pipeline_executions(store: dict[str, Any], pipeline_id: str = None, document_id: str = None,
                            status: str = None, started_after: datetime = None, started_before: datetime = None,
                            sort_by: str = "started_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipeline_executions"].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if document_id:
        items = [i for i in items if i.get("document_id") == document_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if started_after:
        items = [i for i in items if i.get("started_at") and i["started_at"] >= started_after]
    if started_before:
        items = [i for i in items if i.get("started_at") and i["started_at"] <= started_before]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def cancel_pipeline_execution(store: dict[str, Any], execution_id: str):
    record = store["pipeline_executions"].get(execution_id)
    if not record:
        return None
    if record["status"] not in ("queued", "running"):
        return False
    record["status"] = "cancelled"
    record["completed_at"] = datetime.utcnow()
    return record


def retry_pipeline_execution(store: dict[str, Any], execution_id: str) -> dict:
    original = store["pipeline_executions"].get(execution_id)
    new_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    step_results = [
        {**sr, "status": "pending", "started_at": None, "completed_at": None, "output": None, "error_message": None}
        for sr in original.get("step_results", [])
    ]
    
    new_execution = {
        "id": new_id,
        "pipeline_id": original["pipeline_id"],
        "document_id": original["document_id"],
        "status": "queued",
        "current_step": None,
        "total_steps": original["total_steps"],
        "step_results": step_results,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "duration_ms": None,
        "created_at": now,
    }
    store["pipeline_executions"][new_id] = new_execution
    return new_execution


# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["agents"].get(agent_id)


def get_agents(store: dict[str, Any], search: str = None, agent_type: str = None,
               is_active: bool = None, sort_by: str = "name", order: str = "asc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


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
    del store["agents"][agent_id]
    return True


def test_agent(store: dict[str, Any], agent_id: str, data: AgentTestRequest) -> dict:
    agent = store["agents"].get(agent_id)
    start_time = time.time()
    
    try:
        output = {
            "agent_type": agent["agent_type"],
            "input_processed": True,
            "input_keys": list(data.test_input.keys()),
            "result": "Test execution successful",
        }
        execution_time = int((time.time() - start_time) * 1000) + random.randint(10, 100)
        return {
            "success": True,
            "output": output,
            "error_message": None,
            "execution_time_ms": execution_time,
        }
    except Exception as e:
        execution_time = int((time.time() - start_time) * 1000)
        return {
            "success": False,
            "output": None,
            "error_message": str(e),
            "execution_time_ms": execution_time,
        }


# Integration functions
def create_integration(store: dict[str, Any], data: IntegrationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "integration_type": data.integration_type,
        "config": data.config,
        "is_active": data.is_active if data.is_active is not None else True,
        "last_tested_at": None,
        "last_test_status": None,
        "created_at": now,
        "updated_at": now,
    }
    store["integrations"][record_id] = record
    return record


def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store["integrations"].get(integration_id)


def get_integrations(store: dict[str, Any], search: str = None, integration_type: str = None,
                     is_active: bool = None, sort_by: str = "name", order: str = "asc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["integrations"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if integration_type:
        items = [i for i in items if i.get("integration_type") == integration_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def update_integration(store: dict[str, Any], integration_id: str, data: IntegrationUpdateRequest) -> Optional[dict]:
    record = store["integrations"].get(integration_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "credentials":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["integrations"]:
        return False
    del store["integrations"][integration_id]
    return True


def test_integration(store: dict[str, Any], integration_id: str) -> dict:
    record = store["integrations"].get(integration_id)
    now = datetime.utcnow()
    response_time = random.randint(50, 500)
    success = random.random() > 0.1
    
    record["last_tested_at"] = now
    record["last_test_status"] = "success" if success else "failure"
    record["updated_at"] = now
    
    return {
        "success": success,
        "message": "Connection successful" if success else "Connection failed",
        "response_time_ms": response_time,
        "details": {"endpoint": record.get("config", {}).get("endpoint", "N/A")},
    }


# Workflow functions
def create_workflow(store: dict[str, Any], data: WorkflowCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    steps_data = [s.model_dump() for s in data.steps]
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "trigger_type": data.trigger_type,
        "trigger_config": data.trigger_config,
        "steps": steps_data,
        "status": data.status or "draft",
        "last_run_at": None,
        "run_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    return record


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def get_workflows(store: dict[str, Any], search: str = None, status: str = None,
                  trigger_type: str = None, sort_by: str = "name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflows"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if trigger_type:
        items = [i for i in items if i.get("trigger_type") == trigger_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdateRequest) -> Optional[dict]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "steps" in update_data and update_data["steps"]:
        update_data["steps"] = [s.model_dump() if hasattr(s, 'model_dump') else s for s in update_data["steps"]]
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    del store["workflows"][workflow_id]
    return True


def execute_workflow(store: dict[str, Any], workflow_id: str, data: Optional[WorkflowExecuteRequest]) -> dict:
    workflow = store["workflows"].get(workflow_id)
    execution_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    steps = workflow.get("steps", [])
    step_results = [
        {
            "step_order": s["step_order"],
            "action_type": s["action_type"],
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "output": None,
            "error_message": None,
        }
        for s in steps
    ]
    
    execution = {
        "id": execution_id,
        "workflow_id": workflow_id,
        "status": "running",
        "current_step": 1,
        "total_steps": len(steps),
        "step_results": step_results,
        "input_data": data.input_data if data else None,
        "output_data": None,
        "error_message": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store["workflow_executions"][execution_id] = execution
    
    for i, sr in enumerate(step_results):
        sr["status"] = "completed"
        sr["started_at"] = now + timedelta(milliseconds=100 * i)
        sr["completed_at"] = now + timedelta(milliseconds=100 * (i + 1))
        sr["output"] = {"action_completed": True}
    
    execution["status"] = "completed"
    execution["completed_at"] = now + timedelta(seconds=1)
    execution["output_data"] = {"workflow_completed": True}
    
    workflow["last_run_at"] = now
    workflow["run_count"] = workflow.get("run_count", 0) + 1
    workflow["updated_at"] = now
    
    _add_activity(store, "workflow_executed", "workflow_execution", execution_id, workflow["name"], "completed", f"Workflow {workflow['name']} executed successfully")
    
    return execution


# Workflow Execution functions
def get_workflow_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["workflow_executions"].get(execution_id)


def get_workflow_executions(store: dict[str, Any], workflow_id: str = None, status: str = None,
                            started_after: datetime = None, started_before: datetime = None,
                            sort_by: str = "started_at", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflow_executions"].values())
    
    if workflow_id:
        items = [i for i in items if i.get("workflow_id") == workflow_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if started_after:
        items = [i for i in items if i.get("started_at") and i["started_at"] >= started_after]
    if started_before:
        items = [i for i in items if i.get("started_at") and i["started_at"] <= started_before]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], period: str = "week") -> dict:
    now = datetime.utcnow()
    if period == "today":
        start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif period == "week":
        start_date = now - timedelta(days=7)
    elif period == "month":
        start_date = now - timedelta(days=30)
    else:
        start_date = now - timedelta(days=365)
    
    documents = list(store["documents"].values())
    docs_in_period = [d for d in documents if d.get("created_at") and d["created_at"] >= start_date]
    
    documents_processed = len([d for d in docs_in_period if d.get("status") in ("extracted", "validated")])
    documents_pending = len([d for d in docs_in_period if d.get("status") == "pending"])
    documents_failed = len([d for d in docs_in_period if d.get("status") == "failed"])
    
    extractions = list(store["extractions"].values())
    extractions_in_period = [e for e in extractions if e.get("created_at") and e["created_at"] >= start_date]
    extractions_completed = len([e for e in extractions_in_period if e.get("status") == "completed"])
    
    validation_results = list(store["validation_results"].values())
    results_in_period = [r for r in validation_results if r.get("created_at") and r["created_at"] >= start_date]
    validations_passed = len([r for r in results_in_period if r.get("is_valid")])
    validations_failed = len([r for r in results_in_period if not r.get("is_valid")])
    
    workflow_executions = list(store["workflow_executions"].values())
    wf_in_period = [w for w in workflow_executions if w.get("created_at") and w["created_at"] >= start_date]
    workflows_executed = len(wf_in_period)
    
    pipeline_executions = list(store["pipeline_executions"].values())
    pe_in_period = [p for p in pipeline_executions if p.get("created_at") and p["created_at"] >= start_date]
    durations = [p.get("duration_ms", 0) for p in pe_in_period if p.get("duration_ms")]
    average_processing_time_ms = int(sum(durations) / len(durations)) if durations else 0
    
    confidence_scores = [e.get("confidence_score", 0) for e in extractions_in_period if e.get("confidence_score")]
    average_confidence_score = round(sum(confidence_scores) / len(confidence_scores), 2) if confidence_scores else 0.0
    
    processing_trend = []
    for i in range(7):
        day = (now - timedelta(days=6 - i)).date()
        count = len([d for d in docs_in_period if d.get("created_at") and d["created_at"].date() == day])
        processing_trend.append({"date": day.isoformat(), "count": count})
    
    return {
        "period": period,
        "documents_processed": documents_processed,
        "documents_pending": documents_pending,
        "documents_failed": documents_failed,
        "extractions_completed": extractions_completed,
        "validations_passed": validations_passed,
        "validations_failed": validations_failed,
        "workflows_executed": workflows_executed,
        "average_processing_time_ms": average_processing_time_ms,
        "average_confidence_score": average_confidence_score,
        "processing_trend": processing_trend,
    }


def _add_activity(store: dict[str, Any], activity_type: str, entity_type: str,
                  entity_id: str, entity_name: str, status: str, message: str):
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "status": status,
        "message": message,
        "timestamp": datetime.utcnow(),
    }
    store["activity_logs"][activity_id] = activity


def get_dashboard_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activity_logs"].values())
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    return {"items": items[:limit]}


# Configuration Template functions
def create_configuration_template(store: dict[str, Any], data: ConfigurationTemplateCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["configuration_templates"][record_id] = record
    return record


def get_configuration_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["configuration_templates"].get(template_id)


def get_configuration_templates(store: dict[str, Any], search: str = None, template_type: str = None,
                                sort_by: str = "name", order: str = "asc",
                                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["configuration_templates"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if template_type:
        items = [i for i in items if i.get("template_type") == template_type]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def update_configuration_template(store: dict[str, Any], template_id: str, data: ConfigurationTemplateUpdateRequest) -> Optional[dict]:
    record = store["configuration_templates"].get(template_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_configuration_template(store: dict[str, Any], template_id: str) -> bool:
    if template_id not in store["configuration_templates"]:
        return False
    del store["configuration_templates"][template_id]
    return True


# Seed data function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["agents"]:
        return
    
    now = datetime.utcnow()
    
    # Create Agents
    agent_ids = []
    agents_data = [
        {"name": "Invoice Extractor", "description": "Extracts data from invoice documents", "agent_type": "extractor", "config": {"model_name": "invoice-v2", "confidence_threshold": 0.8}, "is_active": True},
        {"name": "Receipt OCR Agent", "description": "OCR extraction for receipts", "agent_type": "extractor", "config": {"model_name": "receipt-ocr-v1", "language": "en"}, "is_active": True},
        {"name": "Data Validator", "description": "Validates extracted data against rules", "agent_type": "validator", "config": {"rules": ["required_fields", "format_check"]}, "is_active": True},
        {"name": "Currency Transformer", "description": "Transforms currency values", "agent_type": "transformer", "config": {"target_currency": "USD"}, "is_active": True},
        {"name": "Email Notifier", "description": "Sends email notifications", "agent_type": "notifier", "config": {"smtp_host": "smtp.example.com"}, "is_active": True},
    ]
    for agent_data in agents_data:
        agent_id = str(uuid.uuid4())
        agent_ids.append(agent_id)
        store["agents"][agent_id] = {
            "id": agent_id,
            **agent_data,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }
    
    # Create Validation Rules
    rules_data = [
        {"name": "Invoice Number Required", "description": "Invoice number must be present", "rule_type": "required", "field_name": "invoice_number", "rule_config": {}, "error_message": "Invoice number is required", "severity": "error", "priority": 10, "is_active": True},
        {"name": "Amount Range Check", "description": "Total amount must be positive", "rule_type": "range", "field_name": "total_amount", "rule_config": {"min": 0, "max": 1000000}, "error_message": "Amount must be between 0 and 1,000,000", "severity": "error", "priority": 20, "is_active": True},
        {"name": "Date Format", "description": "Date must be in YYYY-MM-DD format", "rule_type": "format", "field_name": "date", "rule_config": {"pattern": r"^\d{4}-\d{2}-\d{2}$"}, "error_message": "Invalid date format", "severity": "warning", "priority": 30, "is_active": True},
        {"name": "Vendor Name Required", "description": "Vendor name must be present", "rule_type": "required", "field_name": "vendor_name", "rule_config": {}, "error_message": "Vendor name is required", "severity": "error", "priority": 15, "is_active": True},
    ]
    for rule_data in rules_data:
        rule_id = str(uuid.uuid4())
        store["validation_rules"][rule_id] = {
            "id": rule_id,
            **rule_data,
            "created_at": now - timedelta(days=25),
            "updated_at": now - timedelta(days=3),
        }
    
    # Create Pipelines
    pipeline_ids = []
    pipelines_data = [
        {"name": "Invoice Processing Pipeline", "description": "Standard invoice processing workflow", "document_type": "invoice", "steps": [{"step_order": 1, "agent_id": agent_ids[0], "step_config": {}, "on_failure": "stop"}, {"step_order": 2, "agent_id": agent_ids[2], "step_config": {}, "on_failure": "continue"}], "is_active": True, "config": {}},
        {"name": "Receipt Processing Pipeline", "description": "Receipt OCR and extraction", "document_type": "receipt", "steps": [{"step_order": 1, "agent_id": agent_ids[1], "step_config": {}, "on_failure": "stop"}], "is_active": True, "config": {}},
        {"name": "Contract Analysis Pipeline", "description": "Contract document analysis", "document_type": "contract", "steps": [{"step_order": 1, "agent_id": agent_ids[0], "step_config": {"mode": "contract"}, "on_failure": "stop"}, {"step_order": 2, "agent_id": agent_ids[3], "step_config": {}, "on_failure": "skip"}], "is_active": True, "config": {}},
    ]
    for pipeline_data in pipelines_data:
        pipeline_id = str(uuid.uuid4())
        pipeline_ids.append(pipeline_id)
        store["pipelines"][pipeline_id] = {
            "id": pipeline_id,
            **pipeline_data,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=2),
        }
    
    # Create Integrations
    integrations_data = [
        {"name": "SAP ERP Integration", "description": "Integration with SAP for invoice posting", "integration_type": "erp", "config": {"endpoint": "https://sap.example.com/api", "timeout": 30}, "is_active": True},
        {"name": "AWS S3 Storage", "description": "Document storage on S3", "integration_type": "file_storage", "config": {"bucket": "documents-bucket", "region": "us-east-1"}, "is_active": True},
        {"name": "Salesforce CRM", "description": "Customer data sync", "integration_type": "crm", "config": {"instance_url": "https://company.salesforce.com"}, "is_active": True},
        {"name": "Webhook Notification", "description": "External webhook for notifications", "integration_type": "webhook", "config": {"url": "https://webhook.example.com/notify"}, "is_active": True},
    ]
    for integration_data in integrations_data:
        integration_id = str(uuid.uuid4())
        store["integrations"][integration_id] = {
            "id": integration_id,
            **integration_data,
            "last_tested_at": now - timedelta(days=1),
            "last_test_status": "success",
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=1),
        }
    
    # Create Workflows
    workflows_data = [
        {"name": "Invoice Auto-Processing", "description": "Automatic invoice processing and posting", "trigger_type": "document_upload", "trigger_config": {"document_types": ["invoice"]}, "steps": [{"step_order": 1, "action_type": "process_document", "action_config": {"pipeline_id": pipeline_ids[0]}, "on_failure": "stop", "retry_count": 2}, {"step_order": 2, "action_type": "validate", "action_config": {}, "on_failure": "stop", "retry_count": 0}, {"step_order": 3, "action_type": "send_to_integration", "action_config": {"integration_type": "erp"}, "on_failure": "retry", "retry_count": 3}], "status": "active", "run_count": 45},
        {"name": "Daily Report Workflow", "description": "Generate daily processing reports", "trigger_type": "scheduled", "trigger_config": {"cron": "0 9 * * *"}, "steps": [{"step_order": 1, "action_type": "transform", "action_config": {"report_type": "daily"}, "on_failure": "stop", "retry_count": 0}, {"step_order": 2, "action_type": "notify", "action_config": {"recipients": ["admin@example.com"]}, "on_failure": "continue", "retry_count": 1}], "status": "active", "run_count": 30},
        {"name": "Manual Review Workflow", "description": "Manual document review process", "trigger_type": "manual", "trigger_config": {}, "steps": [{"step_order": 1, "action_type": "process_document", "action_config": {}, "on_failure": "stop", "retry_count": 0}, {"step_order": 2, "action_type": "notify", "action_config": {"type": "review_required"}, "on_failure": "continue", "retry_count": 0}], "status": "draft", "run_count": 0},
    ]
    for workflow_data in workflows_data:
        workflow_id = str(uuid.uuid4())
        store["workflows"][workflow_id] = {
            "id": workflow_id,
            **workflow_data,
            "last_run_at": now - timedelta(hours=2) if workflow_data["run_count"] > 0 else None,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1),
        }
    
    # Create Documents
    documents_data = [
        {"filename": "invoice_acme_2024_001.pdf", "document_type": "invoice", "source": "upload", "status": "validated", "file_size_bytes": 125400, "mime_type": "application/pdf", "metadata": {"vendor": "ACME Corp", "po_number": "PO-2024-001"}},
        {"filename": "receipt_office_supplies.jpg", "document_type": "receipt", "source": "scan", "status": "extracted", "file_size_bytes": 85200, "mime_type": "image/jpeg", "metadata": {"category": "office_supplies"}},
        {"filename": "contract_vendor_agreement.pdf", "document_type": "contract", "source": "email", "status": "pending", "file_size_bytes": 450000, "mime_type": "application/pdf", "metadata": {"contract_type": "service_agreement"}},
        {"filename": "invoice_globex_march.pdf", "document_type": "invoice", "source": "api", "status": "processing", "file_size_bytes": 98500, "mime_type": "application/pdf", "metadata": {"vendor": "Globex Inc"}},
        {"filename": "expense_report_q1.xlsx", "document_type": "report", "source": "upload", "status": "failed", "file_size_bytes": 67800, "mime_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "metadata": {"quarter": "Q1", "year": "2024"}, "error_message": "Unsupported format for extraction"},
    ]
    doc_ids = []
    for i, doc_data in enumerate(documents_data):
        doc_id = str(uuid.uuid4())
        doc_ids.append(doc_id)
        store["documents"][doc_id] = {
            "id": doc_id,
            **doc_data,
            "error_message": doc_data.get("error_message"),
            "created_at": now - timedelta(days=5 - i),
            "updated_at": now - timedelta(hours=i * 2),
        }
    
    # Create Extractions for completed documents
    extraction_data = [
        {"document_id": doc_ids[0], "status": "completed", "extracted_data": {"vendor_name": "ACME Corp", "invoice_number": "INV-2024-001", "total_amount": 5250.00, "date": "2024-01-15", "line_items": [{"description": "Consulting Services", "amount": 5000.00}, {"description": "Travel Expenses", "amount": 250.00}]}, "confidence_score": 0.95, "field_confidences": {"vendor_name": 0.98, "invoice_number": 0.99, "total_amount": 0.92, "date": 0.97}},
        {"document_id": doc_ids[1], "status": "completed", "extracted_data": {"merchant": "Office Depot", "total": 156.78, "date": "2024-01-20", "items": ["Printer Paper", "Pens", "Notebooks"]}, "confidence_score": 0.88, "field_confidences": {"merchant": 0.92, "total": 0.85, "date": 0.90}},
    ]
    for ext_data in extraction_data:
        ext_id = str(uuid.uuid4())
        store["extractions"][ext_id] = {
            "id": ext_id,
            **ext_data,
            "pipeline_execution_id": None,
            "raw_text": "Sample raw OCR text from document",
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=3),
        }
    
    # Create Configuration Templates
    templates_data = [
        {"name": "Standard Invoice Pipeline", "description": "Template for invoice processing pipelines", "template_type": "pipeline", "template_data": {"document_type": "invoice", "steps": [{"step_order": 1, "agent_type": "extractor"}, {"step_order": 2, "agent_type": "validator"}]}},
        {"name": "OCR Extractor Agent", "description": "Template for OCR extraction agents", "template_type": "agent", "template_data": {"agent_type": "extractor", "config": {"model_name": "ocr-v2", "confidence_threshold": 0.85}}},
        {"name": "Basic Validation Rules", "description": "Common validation rules template", "template_type": "validation", "template_data": {"rules": [{"type": "required", "fields": ["invoice_number", "total_amount"]}, {"type": "format", "field": "date", "pattern": "YYYY-MM-DD"}]}},
    ]
    for template_data in templates_data:
        template_id = str(uuid.uuid4())
        store["configuration_templates"][template_id] = {
            "id": template_id,
            **template_data,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=5),
        }
    
    # Add some activity logs
    activities = [
        {"activity_type": "document_uploaded", "entity_type": "document", "entity_id": doc_ids[0], "entity_name": "invoice_acme_2024_001.pdf", "status": "pending", "message": "Document uploaded successfully"},
        {"activity_type": "extraction_completed", "entity_type": "extraction", "entity_id": str(uuid.uuid4()), "entity_name": "invoice_acme_2024_001.pdf", "status": "completed", "message": "Extraction completed with 95% confidence"},
        {"activity_type": "validation_completed", "entity_type": "validation_result", "entity_id": str(uuid.uuid4()), "entity_name": "invoice_acme_2024_001.pdf", "status": "passed", "message": "All validation rules passed"},
        {"activity_type": "workflow_executed", "entity_type": "workflow_execution", "entity_id": str(uuid.uuid4()), "entity_name": "Invoice Auto-Processing", "status": "completed", "message": "Workflow completed successfully"},
        {"activity_type": "error_occurred", "entity_type": "document", "entity_id": doc_ids[4], "entity_name": "expense_report_q1.xlsx", "status": "failed", "message": "Unsupported format for extraction"},
    ]
    for i, activity in enumerate(activities):
        activity_id = str(uuid.uuid4())
        store["activity_logs"][activity_id] = {
            "id": activity_id,
            **activity,
            "timestamp": now - timedelta(hours=i),
        }