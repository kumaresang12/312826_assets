import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    AgentCreate, AgentUpdate,
    PipelineCreate, PipelineUpdate,
    ExecutionCreate,
    DataSourceCreate, DataSourceUpdate,
    InsightUpdate,
    MessageCreate,
    WorkflowCreate, WorkflowUpdate,
    CustomerSegmentCreate, CustomerSegmentUpdate, SegmentAnalysisRequest,
    MLModelCreate, MLModelUpdate, ModelTrainingRequest,
    SettingsUpdate,
    WebhookCreate, WebhookUpdate,
    PipelineStep, RetryPolicy, StepResult,
)


# Agent Functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "agent_type": data.agent_type,
        "status": "idle",
        "configuration": data.configuration or {},
        "capabilities": data.capabilities or [],
        "max_concurrent_tasks": data.max_concurrent_tasks,
        "current_task_count": 0,
        "last_active_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    _create_audit_log(store, "agent", record_id, "create")
    return record


def get_agents(store: dict[str, Any], search: str = None, agent_type: str = None,
               status: str = None, sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["agents"].get(agent_id)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "agent", agent_id, "update")
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    agent = store["agents"][agent_id]
    if agent.get("status") == "busy":
        return False
    del store["agents"][agent_id]
    messages_to_delete = [m_id for m_id, m in store["messages"].items() 
                          if m.get("sender_agent_id") == agent_id]
    for m_id in messages_to_delete:
        del store["messages"][m_id]
    _create_audit_log(store, "agent", agent_id, "delete")
    return True


def start_agent(store: dict[str, Any], agent_id: str) -> Union[dict, str, None]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    if record.get("status") in ["active", "error"]:
        return "error"
    record["status"] = "active"
    record["last_active_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "agent", agent_id, "start")
    return record


def stop_agent(store: dict[str, Any], agent_id: str) -> Union[dict, str, None]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    if record.get("status") == "offline":
        return "error"
    record["status"] = "offline"
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "agent", agent_id, "stop")
    return record


# Pipeline Functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    steps = [s.model_dump() if hasattr(s, 'model_dump') else s for s in (data.steps or [])]
    retry_policy = data.retry_policy.model_dump() if data.retry_policy else None
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "pipeline_type": data.pipeline_type,
        "status": "draft",
        "steps": steps,
        "schedule_cron": data.schedule_cron,
        "timeout_seconds": data.timeout_seconds,
        "retry_policy": retry_policy,
        "last_run_at": None,
        "next_run_at": None,
        "total_executions": 0,
        "successful_executions": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["pipelines"][record_id] = record
    _create_audit_log(store, "pipeline", record_id, "create")
    return record


def get_pipelines(store: dict[str, Any], search: str = None, status: str = None,
                  pipeline_type: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipelines"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store["pipelines"].get(pipeline_id)


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store["pipelines"].get(pipeline_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "steps" in update_data and update_data["steps"]:
        update_data["steps"] = [s.model_dump() if hasattr(s, 'model_dump') else s for s in update_data["steps"]]
    if "retry_policy" in update_data and update_data["retry_policy"]:
        rp = update_data["retry_policy"]
        update_data["retry_policy"] = rp.model_dump() if hasattr(rp, 'model_dump') else rp
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "pipeline", pipeline_id, "update")
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store["pipelines"]:
        return False
    del store["pipelines"][pipeline_id]
    executions_to_delete = [e_id for e_id, e in store["executions"].items() 
                            if e.get("pipeline_id") == pipeline_id]
    for e_id in executions_to_delete:
        logs_to_delete = [l_id for l_id, l in store["log_entries"].items() 
                          if l.get("execution_id") == e_id]
        for l_id in logs_to_delete:
            del store["log_entries"][l_id]
        del store["executions"][e_id]
    _create_audit_log(store, "pipeline", pipeline_id, "delete")
    return True


def execute_pipeline(store: dict[str, Any], pipeline_id: str, data: Optional[ExecutionCreate] = None) -> Union[dict, str, None]:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return None
    if pipeline.get("status") in ["draft", "paused"]:
        return "invalid"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    parameters = data.parameters if data and data.parameters else {}
    priority = data.priority if data else "normal"
    step_results = []
    for step in pipeline.get("steps", []):
        step_results.append({
            "step_id": step.get("step_id"),
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "output": None,
            "error_message": None
        })
    record = {
        "id": record_id,
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline.get("name"),
        "status": "pending",
        "priority": priority,
        "parameters": parameters,
        "current_step": None,
        "progress_percent": 0,
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "step_results": step_results,
        "created_at": now,
    }
    store["executions"][record_id] = record
    pipeline["total_executions"] = pipeline.get("total_executions", 0) + 1
    pipeline["last_run_at"] = now
    _create_audit_log(store, "execution", record_id, "execute")
    _create_log_entry(store, record_id, None, "info", f"Execution started for pipeline {pipeline.get('name')}")
    return record


# Execution Functions
def get_executions(store: dict[str, Any], pipeline_id: str = None, status: str = None,
                   started_after: datetime = None, started_before: datetime = None,
                   sort_by: str = "started_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["executions"].values())
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if started_after:
        items = [i for i in items if i.get("started_at") and i["started_at"] >= started_after]
    if started_before:
        items = [i for i in items if i.get("started_at") and i["started_at"] <= started_before]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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
    return store["executions"].get(execution_id)


def cancel_execution(store: dict[str, Any], execution_id: str) -> Union[dict, str, None]:
    record = store["executions"].get(execution_id)
    if not record:
        return None
    if record.get("status") in ["completed", "failed", "cancelled"]:
        return "invalid"
    record["status"] = "cancelled"
    record["completed_at"] = datetime.utcnow()
    if record.get("started_at"):
        duration = (record["completed_at"] - record["started_at"]).total_seconds() * 1000
        record["duration_ms"] = int(duration)
    _create_log_entry(store, execution_id, None, "warning", "Execution cancelled")
    return record


def get_execution_logs(store: dict[str, Any], execution_id: str, level: str = None,
                       page: int = 1, page_size: int = 100) -> Optional[dict]:
    if execution_id not in store["executions"]:
        return None
    items = [l for l in store["log_entries"].values() if l.get("execution_id") == execution_id]
    if level:
        items = [i for i in items if i.get("level") == level]
    items.sort(key=lambda i: i.get("timestamp") or "", reverse=False)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def _create_log_entry(store: dict[str, Any], execution_id: str, step_id: str = None,
                      level: str = "info", message: str = "", metadata: dict = None) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "execution_id": execution_id,
        "step_id": step_id,
        "level": level,
        "message": message,
        "metadata": metadata,
        "timestamp": datetime.utcnow(),
    }
    store["log_entries"][record_id] = record
    return record


# Data Source Functions
def create_data_source(store: dict[str, Any], data: DataSourceCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "source_type": data.source_type,
        "status": "disconnected",
        "connection_config": data.connection_config,
        "sync_schedule_cron": data.sync_schedule_cron,
        "schema_definition": data.schema_definition,
        "last_sync_at": None,
        "record_count": None,
        "created_at": now,
        "updated_at": now,
    }
    store["data_sources"][record_id] = record
    _create_audit_log(store, "data_source", record_id, "create")
    return record


def get_data_sources(store: dict[str, Any], search: str = None, source_type: str = None,
                     status: str = None, sort_by: str = "created_at", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store["data_sources"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_data_source(store: dict[str, Any], data_source_id: str) -> Optional[dict]:
    return store["data_sources"].get(data_source_id)


def update_data_source(store: dict[str, Any], data_source_id: str, data: DataSourceUpdate) -> Optional[dict]:
    record = store["data_sources"].get(data_source_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "data_source", data_source_id, "update")
    return record


def delete_data_source(store: dict[str, Any], data_source_id: str) -> bool:
    if data_source_id not in store["data_sources"]:
        return False
    del store["data_sources"][data_source_id]
    for segment in store["customer_segments"].values():
        if segment.get("data_source_id") == data_source_id:
            segment["data_source_id"] = None
    _create_audit_log(store, "data_source", data_source_id, "delete")
    return True


def test_data_source_connection(store: dict[str, Any], data_source_id: str) -> Optional[dict]:
    record = store["data_sources"].get(data_source_id)
    if not record:
        return None
    latency = random.randint(50, 200)
    success = random.random() > 0.1
    if success:
        record["status"] = "connected"
    else:
        record["status"] = "error"
    record["updated_at"] = datetime.utcnow()
    return {
        "success": success,
        "message": "Connection successful" if success else "Connection failed",
        "latency_ms": latency
    }


def sync_data_source(store: dict[str, Any], data_source_id: str) -> Union[dict, str, None]:
    record = store["data_sources"].get(data_source_id)
    if not record:
        return None
    if record.get("status") == "syncing":
        return "invalid"
    record["status"] = "syncing"
    record["last_sync_at"] = datetime.utcnow()
    record["record_count"] = random.randint(1000, 100000)
    record["status"] = "connected"
    record["updated_at"] = datetime.utcnow()
    return record


# Insight Functions
def get_insights(store: dict[str, Any], search: str = None, insight_type: str = None,
                 severity: str = None, status: str = None, execution_id: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["insights"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if insight_type:
        items = [i for i in items if i.get("insight_type") == insight_type]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if execution_id:
        items = [i for i in items if i.get("execution_id") == execution_id]
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"critical": 5, "high": 4, "medium": 3, "low": 2, "info": 1}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "info"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_insight(store: dict[str, Any], insight_id: str) -> Optional[dict]:
    return store["insights"].get(insight_id)


def update_insight(store: dict[str, Any], insight_id: str, data: InsightUpdate) -> Optional[dict]:
    record = store["insights"].get(insight_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "insight", insight_id, "update")
    return record


def _create_insight(store: dict[str, Any], execution_id: str = None, insight_type: str = "summary",
                    title: str = "", description: str = "", severity: str = "info",
                    confidence_score: float = 0.8, data_points: dict = None,
                    recommendations: list = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_id": execution_id,
        "insight_type": insight_type,
        "title": title,
        "description": description,
        "severity": severity,
        "confidence_score": confidence_score,
        "status": "new",
        "data_points": data_points,
        "visualization_config": None,
        "recommendations": recommendations or [],
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["insights"][record_id] = record
    return record


# Message Functions
def get_messages(store: dict[str, Any], sender_agent_id: str = None, receiver_agent_id: str = None,
                 message_type: str = None, correlation_id: str = None,
                 created_after: datetime = None, created_before: datetime = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 50) -> dict:
    items = list(store["messages"].values())
    if sender_agent_id:
        items = [i for i in items if i.get("sender_agent_id") == sender_agent_id]
    if receiver_agent_id:
        items = [i for i in items if i.get("receiver_agent_id") == receiver_agent_id]
    if message_type:
        items = [i for i in items if i.get("message_type") == message_type]
    if correlation_id:
        items = [i for i in items if i.get("correlation_id") == correlation_id]
    if created_after:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= created_after]
    if created_before:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= created_before]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def send_message(store: dict[str, Any], data: MessageCreate) -> Union[dict, str]:
    sender = store["agents"].get(data.sender_agent_id)
    if not sender:
        return "sender_not_found"
    receiver = None
    if data.receiver_agent_id:
        receiver = store["agents"].get(data.receiver_agent_id)
        if not receiver:
            return "receiver_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "sender_agent_id": data.sender_agent_id,
        "sender_agent_name": sender.get("name"),
        "receiver_agent_id": data.receiver_agent_id,
        "receiver_agent_name": receiver.get("name") if receiver else None,
        "message_type": data.message_type,
        "correlation_id": data.correlation_id,
        "payload": data.payload,
        "priority": data.priority,
        "created_at": now,
    }
    store["messages"][record_id] = record
    return record


def get_message(store: dict[str, Any], message_id: str) -> Optional[dict]:
    return store["messages"].get(message_id)


# Workflow Functions
def create_workflow(store: dict[str, Any], data: WorkflowCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "workflow_type": data.workflow_type,
        "status": "draft",
        "definition": data.definition or {},
        "trigger_config": data.trigger_config,
        "last_modified_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    _create_audit_log(store, "workflow", record_id, "create")
    return record


def get_workflows(store: dict[str, Any], search: str = None, status: str = None,
                  workflow_type: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflows"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if workflow_type:
        items = [i for i in items if i.get("workflow_type") == workflow_type]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdate) -> Optional[dict]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["last_modified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "workflow", workflow_id, "update")
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    del store["workflows"][workflow_id]
    _create_audit_log(store, "workflow", workflow_id, "delete")
    return True


def activate_workflow(store: dict[str, Any], workflow_id: str) -> Union[dict, str, None]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    if record.get("status") not in ["draft", "paused"]:
        return "invalid"
    record["status"] = "active"
    record["last_modified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "workflow", workflow_id, "start")
    return record


def pause_workflow(store: dict[str, Any], workflow_id: str) -> Union[dict, str, None]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    if record.get("status") != "active":
        return "invalid"
    record["status"] = "paused"
    record["last_modified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "workflow", workflow_id, "stop")
    return record


# Customer Segment Functions
def create_customer_segment(store: dict[str, Any], data: CustomerSegmentCreate) -> Union[dict, str]:
    if data.data_source_id and data.data_source_id not in store["data_sources"]:
        return "data_source_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "segment_type": data.segment_type,
        "criteria": data.criteria,
        "data_source_id": data.data_source_id,
        "customer_count": 0,
        "average_ltv": None,
        "churn_risk_score": None,
        "last_analyzed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["customer_segments"][record_id] = record
    _create_audit_log(store, "segment", record_id, "create")
    return record


def get_customer_segments(store: dict[str, Any], search: str = None, segment_type: str = None,
                          sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["customer_segments"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if segment_type:
        items = [i for i in items if i.get("segment_type") == segment_type]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_customer_segment(store: dict[str, Any], segment_id: str) -> Optional[dict]:
    return store["customer_segments"].get(segment_id)


def update_customer_segment(store: dict[str, Any], segment_id: str, data: CustomerSegmentUpdate) -> Optional[dict]:
    record = store["customer_segments"].get(segment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "segment", segment_id, "update")
    return record


def delete_customer_segment(store: dict[str, Any], segment_id: str) -> bool:
    if segment_id not in store["customer_segments"]:
        return False
    del store["customer_segments"][segment_id]
    _create_audit_log(store, "segment", segment_id, "delete")
    return True


def analyze_customer_segment(store: dict[str, Any], segment_id: str, data: Optional[SegmentAnalysisRequest] = None) -> Optional[dict]:
    segment = store["customer_segments"].get(segment_id)
    if not segment:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    analysis_types = data.analysis_types if data and data.analysis_types else ["behavioral_analysis"]
    record = {
        "id": record_id,
        "pipeline_id": None,
        "pipeline_name": f"Segment Analysis: {segment.get('name')}",
        "status": "running",
        "priority": "normal",
        "parameters": {"segment_id": segment_id, "analysis_types": analysis_types},
        "current_step": "analyzing",
        "progress_percent": 50,
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "step_results": [],
        "created_at": now,
    }
    store["executions"][record_id] = record
    segment["last_analyzed_at"] = now
    segment["customer_count"] = random.randint(100, 10000)
    segment["average_ltv"] = round(random.uniform(500, 5000), 2)
    segment["churn_risk_score"] = round(random.uniform(0.1, 0.9), 2)
    segment["updated_at"] = now
    return record


# ML Model Functions
def create_ml_model(store: dict[str, Any], data: MLModelCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "model_type": data.model_type,
        "algorithm": data.algorithm,
        "status": "training",
        "hyperparameters": data.hyperparameters or {},
        "feature_columns": data.feature_columns,
        "target_column": data.target_column,
        "accuracy": None,
        "precision_score": None,
        "recall_score": None,
        "f1_score": None,
        "training_duration_ms": None,
        "last_trained_at": None,
        "deployed_at": None,
        "version": "1.0.0",
        "created_at": now,
        "updated_at": now,
    }
    store["ml_models"][record_id] = record
    _create_audit_log(store, "model", record_id, "create")
    return record


def get_ml_models(store: dict[str, Any], search: str = None, model_type: str = None,
                  status: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["ml_models"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if model_type:
        items = [i for i in items if i.get("model_type") == model_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_ml_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    return store["ml_models"].get(model_id)


def update_ml_model(store: dict[str, Any], model_id: str, data: MLModelUpdate) -> Optional[dict]:
    record = store["ml_models"].get(model_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "model", model_id, "update")
    return record


def delete_ml_model(store: dict[str, Any], model_id: str) -> bool:
    if model_id not in store["ml_models"]:
        return False
    del store["ml_models"][model_id]
    _create_audit_log(store, "model", model_id, "delete")
    return True


def train_ml_model(store: dict[str, Any], model_id: str, data: Optional[ModelTrainingRequest] = None) -> Union[dict, str, None]:
    model = store["ml_models"].get(model_id)
    if not model:
        return None
    if data and data.data_source_id and data.data_source_id not in store["data_sources"]:
        return "data_source_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "pipeline_id": None,
        "pipeline_name": f"Model Training: {model.get('name')}",
        "status": "running",
        "priority": "normal",
        "parameters": {"model_id": model_id, "hyperparameters": data.hyperparameters if data else {}},
        "current_step": "training",
        "progress_percent": 30,
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "step_results": [],
        "created_at": now,
    }
    store["executions"][record_id] = record
    model["status"] = "training"
    model["last_trained_at"] = now
    model["training_duration_ms"] = random.randint(10000, 300000)
    model["accuracy"] = round(random.uniform(0.75, 0.99), 4)
    model["precision_score"] = round(random.uniform(0.75, 0.99), 4)
    model["recall_score"] = round(random.uniform(0.75, 0.99), 4)
    model["f1_score"] = round(random.uniform(0.75, 0.99), 4)
    model["status"] = "ready"
    model["updated_at"] = now
    return record


def deploy_ml_model(store: dict[str, Any], model_id: str) -> Union[dict, str, None]:
    model = store["ml_models"].get(model_id)
    if not model:
        return None
    if model.get("status") != "ready":
        return "invalid"
    model["status"] = "deployed"
    model["deployed_at"] = datetime.utcnow()
    model["updated_at"] = datetime.utcnow()
    _create_audit_log(store, "model", model_id, "deploy")
    return model


# Analytics Functions
def get_dashboard_metrics(store: dict[str, Any], time_range: str = "24h") -> dict:
    agents = list(store["agents"].values())
    pipelines = list(store["pipelines"].values())
    executions = list(store["executions"].values())
    insights = list(store["insights"].values())
    data_sources = list(store["data_sources"].values())
    total_agents = len(agents)
    active_agents = sum(1 for a in agents if a.get("status") == "active")
    total_pipelines = len(pipelines)
    active_pipelines = sum(1 for p in pipelines if p.get("status") == "active")
    total_executions = len(executions)
    successful_executions = sum(1 for e in executions if e.get("status") == "completed")
    failed_executions = sum(1 for e in executions if e.get("status") == "failed")
    durations = [e.get("duration_ms", 0) for e in executions if e.get("duration_ms")]
    avg_execution_time = sum(durations) / len(durations) if durations else 0
    total_insights = len(insights)
    critical_insights = sum(1 for i in insights if i.get("severity") == "critical")
    connected_sources = sum(1 for d in data_sources if d.get("status") == "connected")
    total_records = sum(d.get("record_count", 0) or 0 for d in data_sources)
    now = datetime.utcnow()
    execution_trend = []
    for i in range(7):
        ts = now - timedelta(days=i)
        execution_trend.append({
            "timestamp": ts,
            "value": float(random.randint(5, 50))
        })
    agent_utilization = []
    for agent in agents[:5]:
        agent_utilization.append({
            "agent_id": agent["id"],
            "agent_name": agent["name"],
            "utilization_percent": round(random.uniform(10, 90), 2)
        })
    return {
        "total_agents": total_agents,
        "active_agents": active_agents,
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "total_executions": total_executions,
        "successful_executions": successful_executions,
        "failed_executions": failed_executions,
        "average_execution_time_ms": round(avg_execution_time, 2),
        "total_insights": total_insights,
        "critical_insights": critical_insights,
        "data_sources_connected": connected_sources,
        "total_records_processed": total_records,
        "execution_trend": execution_trend,
        "agent_utilization": agent_utilization
    }


def get_agent_performance(store: dict[str, Any], agent_id: str = None, time_range: str = "24h") -> dict:
    agents = list(store["agents"].values())
    if agent_id:
        agents = [a for a in agents if a.get("id") == agent_id]
    messages = list(store["messages"].values())
    items = []
    for agent in agents:
        aid = agent["id"]
        sent = sum(1 for m in messages if m.get("sender_agent_id") == aid)
        received = sum(1 for m in messages if m.get("receiver_agent_id") == aid)
        items.append({
            "agent_id": aid,
            "agent_name": agent.get("name"),
            "tasks_completed": random.randint(10, 100),
            "tasks_failed": random.randint(0, 10),
            "average_task_duration_ms": round(random.uniform(100, 5000), 2),
            "success_rate": round(random.uniform(85, 99), 2),
            "messages_sent": sent,
            "messages_received": received,
            "uptime_percent": round(random.uniform(95, 99.9), 2)
        })
    return {"items": items}


def get_pipeline_metrics(store: dict[str, Any], pipeline_id: str = None, time_range: str = "24h") -> dict:
    pipelines = list(store["pipelines"].values())
    if pipeline_id:
        pipelines = [p for p in pipelines if p.get("id") == pipeline_id]
    executions = list(store["executions"].values())
    items = []
    for pipeline in pipelines:
        pid = pipeline["id"]
        pipe_execs = [e for e in executions if e.get("pipeline_id") == pid]
        total = len(pipe_execs)
        successful = sum(1 for e in pipe_execs if e.get("status") == "completed")
        failed = sum(1 for e in pipe_execs if e.get("status") == "failed")
        durations = [e.get("duration_ms", 0) for e in pipe_execs if e.get("duration_ms")]
        avg_duration = sum(durations) / len(durations) if durations else 0
        sorted_durations = sorted(durations) if durations else [0]
        p50 = sorted_durations[len(sorted_durations) // 2] if sorted_durations else 0
        p95 = sorted_durations[int(len(sorted_durations) * 0.95)] if len(sorted_durations) > 1 else p50
        p99 = sorted_durations[int(len(sorted_durations) * 0.99)] if len(sorted_durations) > 1 else p95
        success_rate = (successful / total * 100) if total > 0 else 0
        items.append({
            "pipeline_id": pid,
            "pipeline_name": pipeline.get("name"),
            "total_executions": total,
            "successful_executions": successful,
            "failed_executions": failed,
            "average_duration_ms": round(avg_duration, 2),
            "p50_duration_ms": float(p50),
            "p95_duration_ms": float(p95),
            "p99_duration_ms": float(p99),
            "success_rate": round(success_rate, 2)
        })
    return {"items": items}


def get_data_quality_metrics(store: dict[str, Any], data_source_id: str = None, time_range: str = "24h") -> dict:
    data_sources = list(store["data_sources"].values())
    if data_source_id:
        data_sources = [d for d in data_sources if d.get("id") == data_source_id]
    total_records = sum(d.get("record_count", 0) or 0 for d in data_sources)
    valid_records = int(total_records * 0.95)
    invalid_records = total_records - valid_records
    source_scores = []
    for ds in data_sources:
        source_scores.append({
            "data_source_id": ds["id"],
            "data_source_name": ds.get("name"),
            "quality_score": round(random.uniform(80, 99), 2),
            "issues_count": random.randint(0, 50)
        })
    return {
        "overall_quality_score": round(random.uniform(85, 98), 2),
        "completeness_score": round(random.uniform(90, 99), 2),
        "accuracy_score": round(random.uniform(88, 99), 2),
        "consistency_score": round(random.uniform(85, 98), 2),
        "timeliness_score": round(random.uniform(80, 99), 2),
        "total_records": total_records,
        "valid_records": valid_records,
        "invalid_records": invalid_records,
        "data_source_scores": source_scores
    }


# Audit Log Functions
def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                   action: str = None, user_id: str = None,
                   created_after: datetime = None, created_before: datetime = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if created_after:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= created_after]
    if created_before:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= created_before]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str,
                      user_id: str = None, changes: dict = None) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id or "system",
        "changes": changes,
        "ip_address": None,
        "user_agent": None,
        "created_at": datetime.utcnow(),
    }
    store["audit_logs"][record_id] = record
    return record


# Settings Functions
def get_settings(store: dict[str, Any]) -> dict:
    if not store["settings"]:
        _init_settings(store)
    return list(store["settings"].values())[0]


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    if not store["settings"]:
        _init_settings(store)
    settings = list(store["settings"].values())[0]
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    return settings


def _init_settings(store: dict[str, Any]) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "default_execution_timeout_seconds": 3600,
        "max_concurrent_executions": 100,
        "retention_days": 90,
        "enable_auto_scaling": False,
        "notification_email": None,
        "slack_webhook_url": None,
        "enable_audit_logging": True,
        "llm_provider": "openai",
        "llm_model": "gpt-4",
        "llm_temperature": 0.7,
        "updated_at": now,
    }
    store["settings"][record_id] = record
    return record


# Webhook Functions
def create_webhook(store: dict[str, Any], data: WebhookCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "url": data.url,
        "event_types": data.event_types,
        "secret": data.secret,
        "headers": data.headers,
        "is_active": data.is_active,
        "last_triggered_at": None,
        "failure_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["webhooks"][record_id] = record
    return record


def get_webhooks(store: dict[str, Any], event_type: str = None, is_active: bool = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["webhooks"].values())
    if event_type:
        items = [i for i in items if event_type in i.get("event_types", [])]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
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


def get_webhook(store: dict[str, Any], webhook_id: str) -> Optional[dict]:
    return store["webhooks"].get(webhook_id)


def update_webhook(store: dict[str, Any], webhook_id: str, data: WebhookUpdate) -> Optional[dict]:
    record = store["webhooks"].get(webhook_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_webhook(store: dict[str, Any], webhook_id: str) -> bool:
    if webhook_id not in store["webhooks"]:
        return False
    del store["webhooks"][webhook_id]
    return True


def test_webhook(store: dict[str, Any], webhook_id: str) -> Optional[dict]:
    record = store["webhooks"].get(webhook_id)
    if not record:
        return None
    success = random.random() > 0.1
    if success:
        record["failure_count"] = 0
    else:
        record["failure_count"] = record.get("failure_count", 0) + 1
    record["last_triggered_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return {
        "success": success,
        "status_code": 200 if success else 500,
        "response_time_ms": random.randint(50, 500),
        "message": "Webhook test successful" if success else "Webhook test failed"
    }


# Seed Data Function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store.get("agents"):
        return
    now = datetime.utcnow()
    agent1_id = str(uuid.uuid4())
    agent2_id = str(uuid.uuid4())
    agent3_id = str(uuid.uuid4())
    agent4_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Pipeline Orchestrator",
        "description": "Central orchestration agent managing pipeline executions",
        "agent_type": "orchestrator",
        "status": "active",
        "configuration": {"max_parallel_pipelines": 10, "priority_queue_enabled": True},
        "capabilities": ["pipeline_coordination", "task_scheduling", "error_recovery"],
        "max_concurrent_tasks": 20,
        "current_task_count": 3,
        "last_active_at": now,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Data Ingestion Worker",
        "description": "Handles data extraction from various sources",
        "agent_type": "ingestion",
        "status": "idle",
        "configuration": {"batch_size": 1000, "retry_on_failure": True},
        "capabilities": ["csv_parsing", "api_extraction", "database_queries"],
        "max_concurrent_tasks": 10,
        "current_task_count": 0,
        "last_active_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(hours=2),
    }
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "ML Analysis Engine",
        "description": "Machine learning model training and inference",
        "agent_type": "ml",
        "status": "busy",
        "configuration": {"gpu_enabled": True, "model_cache_size": 5},
        "capabilities": ["model_training", "prediction", "feature_engineering"],
        "max_concurrent_tasks": 5,
        "current_task_count": 2,
        "last_active_at": now,
        "created_at": now - timedelta(days=20),
        "updated_at": now,
    }
    store["agents"][agent4_id] = {
        "id": agent4_id,
        "name": "Insights Generator",
        "description": "Generates actionable insights from analyzed data",
        "agent_type": "insights",
        "status": "active",
        "configuration": {"llm_model": "gpt-4", "temperature": 0.7},
        "capabilities": ["trend_detection", "anomaly_identification", "recommendation_generation"],
        "max_concurrent_tasks": 8,
        "current_task_count": 1,
        "last_active_at": now,
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }
    pipeline1_id = str(uuid.uuid4())
    pipeline2_id = str(uuid.uuid4())
    pipeline3_id = str(uuid.uuid4())
    store["pipelines"][pipeline1_id] = {
        "id": pipeline1_id,
        "name": "Customer Analytics Pipeline",
        "description": "End-to-end customer behavior analysis workflow",
        "pipeline_type": "analysis",
        "status": "active",
        "steps": [
            {"step_id": "ingest", "name": "Data Ingestion", "agent_type": "ingestion", "action": "extract_data", "parameters": {"source": "crm"}, "depends_on": [], "timeout_seconds": 300},
            {"step_id": "transform", "name": "Data Transformation", "agent_type": "analysis", "action": "transform", "parameters": {}, "depends_on": ["ingest"], "timeout_seconds": 600},
            {"step_id": "analyze", "name": "ML Analysis", "agent_type": "ml", "action": "predict", "parameters": {"model": "churn_predictor"}, "depends_on": ["transform"], "timeout_seconds": 900},
        ],
        "schedule_cron": "0 6 * * *",
        "timeout_seconds": 3600,
        "retry_policy": {"max_retries": 3, "retry_delay_seconds": 60, "exponential_backoff": True},
        "last_run_at": now - timedelta(hours=6),
        "next_run_at": now + timedelta(hours=18),
        "total_executions": 45,
        "successful_executions": 42,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    store["pipelines"][pipeline2_id] = {
        "id": pipeline2_id,
        "name": "Sales Forecasting Pipeline",
        "description": "Predictive analytics for sales trends",
        "pipeline_type": "ml_training",
        "status": "active",
        "steps": [
            {"step_id": "fetch", "name": "Fetch Sales Data", "agent_type": "ingestion", "action": "fetch", "parameters": {}, "depends_on": [], "timeout_seconds": 300},
            {"step_id": "train", "name": "Train Model", "agent_type": "ml", "action": "train", "parameters": {"algorithm": "xgboost"}, "depends_on": ["fetch"], "timeout_seconds": 1800},
        ],
        "schedule_cron": "0 0 * * 0",
        "timeout_seconds": 7200,
        "retry_policy": {"max_retries": 2, "retry_delay_seconds": 120, "exponential_backoff": True},
        "last_run_at": now - timedelta(days=3),
        "next_run_at": now + timedelta(days=4),
        "total_executions": 12,
        "successful_executions": 11,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store["pipelines"][pipeline3_id] = {
        "id": pipeline3_id,
        "name": "Real-time Anomaly Detection",
        "description": "Continuous monitoring for system anomalies",
        "pipeline_type": "insights_generation",
        "status": "draft",
        "steps": [
            {"step_id": "monitor", "name": "Monitor Metrics", "agent_type": "analysis", "action": "collect_metrics", "parameters": {}, "depends_on": [], "timeout_seconds": 60},
            {"step_id": "detect", "name": "Detect Anomalies", "agent_type": "ml", "action": "detect_anomaly", "parameters": {}, "depends_on": ["monitor"], "timeout_seconds": 120},
        ],
        "schedule_cron": None,
        "timeout_seconds": 300,
        "retry_policy": None,
        "last_run_at": None,
        "next_run_at": None,
        "total_executions": 0,
        "successful_executions": 0,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    exec1_id = str(uuid.uuid4())
    exec2_id = str(uuid.uuid4())
    store["executions"][exec1_id] = {
        "id": exec1_id,
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Customer Analytics Pipeline",
        "status": "completed",
        "priority": "normal",
        "parameters": {},
        "current_step": None,
        "progress_percent": 100,
        "started_at": now - timedelta(hours=6),
        "completed_at": now - timedelta(hours=5, minutes=45),
        "duration_ms": 900000,
        "error_message": None,
        "step_results": [
            {"step_id": "ingest", "status": "completed", "started_at": now - timedelta(hours=6), "completed_at": now - timedelta(hours=5, minutes=55), "output": {"records": 15000}, "error_message": None},
            {"step_id": "transform", "status": "completed", "started_at": now - timedelta(hours=5, minutes=55), "completed_at": now - timedelta(hours=5, minutes=50), "output": {"transformed": 14850}, "error_message": None},
            {"step_id": "analyze", "status": "completed", "started_at": now - timedelta(hours=5, minutes=50), "completed_at": now - timedelta(hours=5, minutes=45), "output": {"predictions": 14850}, "error_message": None},
        ],
        "created_at": now - timedelta(hours=6),
    }
    store["executions"][exec2_id] = {
        "id": exec2_id,
        "pipeline_id": pipeline1_id,
        "pipeline_name": "Customer Analytics Pipeline",
        "status": "running",
        "priority": "high",
        "parameters": {"force_refresh": True},
        "current_step": "transform",
        "progress_percent": 45,
        "started_at": now - timedelta(minutes=15),
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "step_results": [
            {"step_id": "ingest", "status": "completed", "started_at": now - timedelta(minutes=15), "completed_at": now - timedelta(minutes=10), "output": {"records": 16200}, "error_message": None},
            {"step_id": "transform", "status": "running", "started_at": now - timedelta(minutes=10), "completed_at": None, "output": None, "error_message": None},
            {"step_id": "analyze", "status": "pending", "started_at": None, "completed_at": None, "output": None, "error_message": None},
        ],
        "created_at": now - timedelta(minutes=15),
    }
    ds1_id = str(uuid.uuid4())
    ds2_id = str(uuid.uuid4())
    ds3_id = str(uuid.uuid4())
    store["data_sources"][ds1_id] = {
        "id": ds1_id,
        "name": "Production PostgreSQL",
        "description": "Main production database with customer and transaction data",
        "source_type": "postgresql",
        "status": "connected",
        "connection_config": {"host": "db.example.com", "port": 5432, "database": "production"},
        "sync_schedule_cron": "*/15 * * * *",
        "schema_definition": {"tables": ["customers", "transactions", "products"]},
        "last_sync_at": now - timedelta(minutes=10),
        "record_count": 2500000,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(minutes=10),
    }
    store["data_sources"][ds2_id] = {
        "id": ds2_id,
        "name": "Marketing API",
        "description": "Marketing platform API for campaign data",
        "source_type": "api",
        "status": "connected",
        "connection_config": {"endpoint": "https://api.marketing.example.com", "auth_type": "oauth2"},
        "sync_schedule_cron": "0 * * * *",
        "schema_definition": None,
        "last_sync_at": now - timedelta(hours=1),
        "record_count": 150000,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(hours=1),
    }
    store["data_sources"][ds3_id] = {
        "id": ds3_id,
        "name": "Snowflake Data Warehouse",
        "description": "Enterprise data warehouse for analytics",
        "source_type": "snowflake",
        "status": "syncing",
        "connection_config": {"account": "xyz123.us-east-1", "warehouse": "ANALYTICS_WH"},
        "sync_schedule_cron": "0 2 * * *",
        "schema_definition": {"schemas": ["RAW", "STAGING", "ANALYTICS"]},
        "last_sync_at": now - timedelta(days=1),
        "record_count": 50000000,
        "created_at": now - timedelta(days=90),
        "updated_at": now,
    }
    insight1_id = str(uuid.uuid4())
    insight2_id = str(uuid.uuid4())
    insight3_id = str(uuid.uuid4())
    store["insights"][insight1_id] = {
        "id": insight1_id,
        "execution_id": exec1_id,
        "insight_type": "anomaly",
        "title": "Unusual Spike in Customer Churn",
        "description": "Detected a 25% increase in churn rate compared to the previous month, primarily affecting the premium tier customers.",
        "severity": "high",
        "confidence_score": 0.92,
        "status": "new",
        "data_points": {"current_churn": 0.08, "previous_churn": 0.064, "affected_segment": "premium"},
        "visualization_config": {"chart_type": "line", "time_range": "30d"},
        "recommendations": ["Review recent pricing changes", "Analyze customer support tickets", "Schedule retention campaign"],
        "notes": None,
        "created_at": now - timedelta(hours=5),
        "updated_at": now - timedelta(hours=5),
    }
    store["insights"][insight2_id] = {
        "id": insight2_id,
        "execution_id": exec1_id,
        "insight_type": "trend",
        "title": "Growing Mobile App Engagement",
        "description": "Mobile app usage has increased by 40% over the past quarter with strong correlation to email campaign clicks.",
        "severity": "info",
        "confidence_score": 0.88,
        "status": "acknowledged",
        "data_points": {"mobile_growth": 0.40, "correlation_score": 0.78},
        "visualization_config": {"chart_type": "bar", "comparison": True},
        "recommendations": ["Increase mobile-first content", "Optimize app onboarding"],
        "notes": "Discussed in weekly analytics meeting",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    store["insights"][insight3_id] = {
        "id": insight3_id,
        "execution_id": None,
        "insight_type": "prediction",
        "title": "Q4 Revenue Forecast",
        "description": "Based on current trends, Q4 revenue is projected to exceed target by 12% with 85% confidence.",
        "severity": "medium",
        "confidence_score": 0.85,
        "status": "new",
        "data_points": {"projected_revenue": 4500000, "target": 4000000, "variance_percent": 12},
        "visualization_config": {"chart_type": "gauge", "thresholds": [80, 100, 120]},
        "recommendations": ["Consider expanding inventory", "Review staffing for increased demand"],
        "notes": None,
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["messages"][msg1_id] = {
        "id": msg1_id,
        "sender_agent_id": agent1_id,
        "sender_agent_name": "Pipeline Orchestrator",
        "receiver_agent_id": agent2_id,
        "receiver_agent_name": "Data Ingestion Worker",
        "message_type": "task_assignment",
        "correlation_id": exec2_id,
        "payload": {"task": "ingest_data", "source": "crm", "priority": "high"},
        "priority": "high",
        "created_at": now - timedelta(minutes=15),
    }
    store["messages"][msg2_id] = {
        "id": msg2_id,
        "sender_agent_id": agent2_id,
        "sender_agent_name": "Data Ingestion Worker",
        "receiver_agent_id": agent1_id,
        "receiver_agent_name": "Pipeline Orchestrator",
        "message_type": "status_update",
        "correlation_id": exec2_id,
        "payload": {"status": "completed", "records_processed": 16200},
        "priority": "normal",
        "created_at": now - timedelta(minutes=10),
    }
    wf1_id = str(uuid.uuid4())
    wf2_id = str(uuid.uuid4())
    store["workflows"][wf1_id] = {
        "id": wf1_id,
        "name": "Daily ETL Workflow",
        "description": "Automated daily data extraction, transformation, and loading",
        "workflow_type": "sequential",
        "status": "active",
        "definition": {"steps": ["extract", "validate", "transform", "load", "notify"]},
        "trigger_config": {"schedule": "0 4 * * *", "timezone": "UTC"},
        "last_modified_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    store["workflows"][wf2_id] = {
        "id": wf2_id,
        "name": "Model Retraining Pipeline",
        "description": "Conditional workflow for retraining ML models when accuracy drops",
        "workflow_type": "conditional",
        "status": "draft",
        "definition": {"condition": "accuracy < 0.85", "actions": ["retrain", "validate", "deploy"]},
        "trigger_config": {"event": "model.accuracy.drop"},
        "last_modified_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    seg1_id = str(uuid.uuid4())
    seg2_id = str(uuid.uuid4())
    store["customer_segments"][seg1_id] = {
        "id": seg1_id,
        "name": "High-Value Customers",
        "description": "Customers with lifetime value above $5000",
        "segment_type": "value_based",
        "criteria": {"ltv_min": 5000, "active_last_days": 90},
        "data_source_id": ds1_id,
        "customer_count": 2500,
        "average_ltv": 8750.50,
        "churn_risk_score": 0.15,
        "last_analyzed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    store["customer_segments"][seg2_id] = {
        "id": seg2_id,
        "name": "At-Risk Customers",
        "description": "Customers showing signs of churn",
        "segment_type": "behavioral",
        "criteria": {"engagement_drop": 0.5, "last_purchase_days": 60},
        "data_source_id": ds1_id,
        "customer_count": 1200,
        "average_ltv": 1250.00,
        "churn_risk_score": 0.72,
        "last_analyzed_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=6),
    }
    model1_id = str(uuid.uuid4())
    model2_id = str(uuid.uuid4())
    store["ml_models"][model1_id] = {
        "id": model1_id,
        "name": "Customer Churn Predictor",
        "description": "Gradient boosting model for predicting customer churn probability",
        "model_type": "classification",
        "algorithm": "xgboost",
        "status": "deployed",
        "hyperparameters": {"max_depth": 6, "learning_rate": 0.1, "n_estimators": 200},
        "feature_columns": ["tenure", "monthly_charges", "total_charges", "contract_type", "payment_method"],
        "target_column": "churned",
        "accuracy": 0.8750,
        "precision_score": 0.8420,
        "recall_score": 0.8180,
        "f1_score": 0.8298,
        "training_duration_ms": 125000,
        "last_trained_at": now - timedelta(days=7),
        "deployed_at": now - timedelta(days=5),
        "version": "2.1.0",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    store["ml_models"][model2_id] = {
        "id": model2_id,
        "name": "Sales Forecaster",
        "description": "Time series model for sales prediction",
        "model_type": "time_series",
        "algorithm": "prophet",
        "status": "ready",
        "hyperparameters": {"seasonality_mode": "multiplicative", "changepoint_prior_scale": 0.05},
        "feature_columns": ["date", "sales", "promotions", "holidays"],
        "target_column": "sales",
        "accuracy": 0.9120,
        "precision_score": None,
        "recall_score": None,
        "f1_score": None,
        "training_duration_ms": 85000,
        "last_trained_at": now - timedelta(days=3),
        "deployed_at": None,
        "version": "1.3.0",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    webhook1_id = str(uuid.uuid4())
    store["webhooks"][webhook1_id] = {
        "id": webhook1_id,
        "name": "Slack Notifications",
        "url": "https://hooks.slack.com/services/xxx/yyy/zzz",
        "event_types": ["execution.completed", "execution.failed", "insight.generated"],
        "secret": None,
        "headers": {"Content-Type": "application/json"},
        "is_active": True,
        "last_triggered_at": now - timedelta(hours=5),
        "failure_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=5),
    }
    _init_settings(store)