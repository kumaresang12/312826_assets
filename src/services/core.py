import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    AgentCreate, AgentUpdate, PipelineCreate, PipelineUpdate, PipelineExecuteRequest,
    DataSourceCreate, DataSourceUpdate, AnalysisCreate, AnalysisUpdate,
    InsightStatusUpdate, WorkflowCreate, WorkflowUpdate, MessageCreate, SettingsUpdate,
    RetryPolicy, TriggerConfig, NotificationConfig, SecuritySettings
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _create_event(store: dict[str, Any], entity_type: str, entity_id: str,
                  entity_name: str, event_type: str, changes: dict = None,
                  metadata: dict = None, actor: str = None) -> dict:
    event_id = str(uuid.uuid4())
    event = {
        "id": event_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "event_type": event_type,
        "actor": actor,
        "changes": changes,
        "metadata": metadata,
        "created_at": _now()
    }
    store["events"][event_id] = event
    return event


# ==================== AGENT FUNCTIONS ====================

def create_agent(store: dict[str, Any], data: AgentCreate) -> Optional[dict]:
    # Check for unique name
    for agent in store["agents"].values():
        if agent["name"].lower() == data.name.lower():
            return None

    agent_id = str(uuid.uuid4())
    now = _now()
    agent = {
        "id": agent_id,
        "name": data.name,
        "description": data.description,
        "agent_type": data.agent_type,
        "status": "active",
        "capabilities": data.capabilities,
        "configuration": data.configuration,
        "autonomy_level": data.autonomy_level,
        "max_concurrent_tasks": data.max_concurrent_tasks,
        "current_tasks": 0,
        "total_tasks_completed": 0,
        "last_active_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["agents"][agent_id] = agent
    _create_event(store, "agent", agent_id, data.name, "created")
    return agent


def get_agents(store: dict[str, Any], search: str = None, agent_type: str = None,
               status: str = None, capability: str = None, sort_by: str = "created_at",
               order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]

    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if capability:
        items = [i for i in items if capability in i.get("capabilities", [])]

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


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["agents"].get(agent_id)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None

    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "agent_type" and agent.get(field) != value:
            changes[field] = {"old": agent.get(field), "new": value}
            agent[field] = value

    agent["updated_at"] = _now()
    _create_event(store, "agent", agent_id, agent["name"], "updated", changes=changes)
    return agent


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    agent = store["agents"].get(agent_id)
    if not agent:
        return False

    agent_name = agent["name"]
    del store["agents"][agent_id]
    _create_event(store, "agent", agent_id, agent_name, "deleted")
    return True


def get_agent_metrics(store: dict[str, Any], agent_id: str, time_range: str) -> dict:
    messages = list(store["messages"].values())
    sent = [m for m in messages if m.get("source_agent_id") == agent_id]
    received = [m for m in messages if m.get("target_agent_id") == agent_id]

    agent = store["agents"].get(agent_id, {})
    completed = agent.get("total_tasks_completed", 0)

    return {
        "agent_id": agent_id,
        "time_range": time_range,
        "tasks_completed": completed,
        "tasks_failed": random.randint(0, 5),
        "avg_task_duration_ms": random.uniform(100, 5000),
        "success_rate": random.uniform(0.85, 0.99),
        "messages_sent": len(sent),
        "messages_received": len(received),
        "cpu_usage_avg": random.uniform(10, 60),
        "memory_usage_avg": random.uniform(20, 70)
    }


# ==================== PIPELINE FUNCTIONS ====================

def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> dict:
    # Validate assigned agents
    for agent_id in data.assigned_agents:
        if agent_id not in store["agents"]:
            return {"error": f"Agent {agent_id} not found"}

    pipeline_id = str(uuid.uuid4())
    now = _now()

    stages = []
    for stage in data.stages:
        stage_dict = stage.model_dump()
        if not stage_dict.get("id"):
            stage_dict["id"] = str(uuid.uuid4())
        stages.append(stage_dict)

    retry_policy = data.retry_policy.model_dump() if data.retry_policy else {
        "max_retries": 3, "retry_delay_seconds": 60, "exponential_backoff": True
    }

    pipeline = {
        "id": pipeline_id,
        "name": data.name,
        "description": data.description,
        "pipeline_type": data.pipeline_type,
        "status": "draft",
        "stages": stages,
        "schedule": data.schedule,
        "timeout_seconds": data.timeout_seconds,
        "retry_policy": retry_policy,
        "assigned_agents": data.assigned_agents,
        "total_executions": 0,
        "successful_executions": 0,
        "last_run_at": None,
        "next_run_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["pipelines"][pipeline_id] = pipeline
    _create_event(store, "pipeline", pipeline_id, data.name, "created")
    return pipeline


def get_pipelines(store: dict[str, Any], search: str = None, status: str = None,
                  pipeline_type: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipelines"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if pipeline_type:
        items = [i for i in items if i.get("pipeline_type") == pipeline_type]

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


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store["pipelines"].get(pipeline_id)


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return None

    changes = {}
    update_data = data.model_dump(exclude_unset=True)

    if "assigned_agents" in update_data:
        for agent_id in update_data["assigned_agents"]:
            if agent_id not in store["agents"]:
                return {"error": f"Agent {agent_id} not found"}

    if "stages" in update_data:
        stages = []
        for stage in update_data["stages"]:
            stage_dict = stage if isinstance(stage, dict) else stage.model_dump()
            if not stage_dict.get("id"):
                stage_dict["id"] = str(uuid.uuid4())
            stages.append(stage_dict)
        update_data["stages"] = stages

    if "retry_policy" in update_data and update_data["retry_policy"]:
        rp = update_data["retry_policy"]
        update_data["retry_policy"] = rp if isinstance(rp, dict) else rp.model_dump()

    for field, value in update_data.items():
        if field != "pipeline_type":
            changes[field] = {"old": pipeline.get(field), "new": value}
            pipeline[field] = value

    pipeline["updated_at"] = _now()
    _create_event(store, "pipeline", pipeline_id, pipeline["name"], "updated", changes=changes)
    return pipeline


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return False

    pipeline_name = pipeline["name"]
    # Delete related executions
    exec_ids_to_delete = [e_id for e_id, e in store["executions"].items() if e["pipeline_id"] == pipeline_id]
    for e_id in exec_ids_to_delete:
        del store["executions"][e_id]

    del store["pipelines"][pipeline_id]
    _create_event(store, "pipeline", pipeline_id, pipeline_name, "deleted")
    return True


def execute_pipeline(store: dict[str, Any], pipeline_id: str,
                     params: Optional[PipelineExecuteRequest] = None) -> Optional[dict]:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return None

    if pipeline["status"] != "active":
        return {"error": "Pipeline must be active to execute"}

    execution_id = str(uuid.uuid4())
    now = _now()

    parameters = params.parameters if params and params.parameters else {}
    priority = params.priority if params else "normal"

    execution = {
        "id": execution_id,
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline["name"],
        "status": "pending",
        "priority": priority,
        "parameters": parameters,
        "stage_results": [],
        "current_stage": None,
        "progress_percent": 0,
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "retry_count": 0,
        "created_at": now
    }
    store["executions"][execution_id] = execution

    pipeline["total_executions"] += 1
    pipeline["last_run_at"] = now
    pipeline["updated_at"] = now

    _create_event(store, "execution", execution_id, f"Execution of {pipeline['name']}", "started")
    return execution


# ==================== EXECUTION FUNCTIONS ====================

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
    return store["executions"].get(execution_id)


def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    execution = store["executions"].get(execution_id)
    if not execution:
        return None

    if execution["status"] not in ["pending", "running"]:
        return {"error": "Only pending or running executions can be cancelled"}

    execution["status"] = "cancelled"
    execution["completed_at"] = _now()
    if execution["started_at"]:
        execution["duration_ms"] = int((execution["completed_at"] - execution["started_at"]).total_seconds() * 1000)

    _create_event(store, "execution", execution_id, f"Execution {execution_id[:8]}", "cancelled")
    return execution


def get_execution_logs(store: dict[str, Any], execution_id: str, level: str = None,
                       page: int = 1, page_size: int = 100) -> dict:
    logs = [l for l in store["execution_logs"].values() if l.get("execution_id") == execution_id]

    if level:
        logs = [l for l in logs if l.get("level") == level]

    logs.sort(key=lambda l: l.get("timestamp") or datetime.min)

    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]

    result_logs = []
    for log in paginated:
        result_logs.append({
            "timestamp": log["timestamp"],
            "level": log["level"],
            "stage": log.get("stage"),
            "message": log["message"],
            "details": log.get("details")
        })

    return {
        "items": result_logs,
        "total": total,
        "page": page,
        "page_size": page_size
    }


# ==================== DATA SOURCE FUNCTIONS ====================

def create_data_source(store: dict[str, Any], data: DataSourceCreate) -> Optional[dict]:
    # Check for unique name
    for ds in store["data_sources"].values():
        if ds["name"].lower() == data.name.lower():
            return None

    ds_id = str(uuid.uuid4())
    now = _now()

    schema_fields = list(data.schema_config.keys()) if data.schema_config else []

    data_source = {
        "id": ds_id,
        "name": data.name,
        "description": data.description,
        "source_type": data.source_type,
        "status": "disconnected",
        "connection_config": data.connection_config,
        "sync_schedule": data.sync_schedule,
        "schema_config": data.schema_config,
        "last_sync_at": None,
        "next_sync_at": None,
        "records_count": None,
        "schema_fields": schema_fields,
        "created_at": now,
        "updated_at": now
    }
    store["data_sources"][ds_id] = data_source
    _create_event(store, "data_source", ds_id, data.name, "created")
    return data_source


def get_data_sources(store: dict[str, Any], search: str = None, source_type: str = None,
                     status: str = None, sort_by: str = "created_at",
                     order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["data_sources"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]

    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]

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


def get_data_source(store: dict[str, Any], ds_id: str) -> Optional[dict]:
    return store["data_sources"].get(ds_id)


def update_data_source(store: dict[str, Any], ds_id: str, data: DataSourceUpdate) -> Optional[dict]:
    ds = store["data_sources"].get(ds_id)
    if not ds:
        return None

    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "source_type":
            changes[field] = {"old": ds.get(field), "new": value}
            ds[field] = value

    ds["updated_at"] = _now()
    _create_event(store, "data_source", ds_id, ds["name"], "updated", changes=changes)
    return ds


def delete_data_source(store: dict[str, Any], ds_id: str) -> Optional[bool]:
    ds = store["data_sources"].get(ds_id)
    if not ds:
        return None

    # Check if any analysis references this data source
    for analysis in store["analyses"].values():
        if analysis.get("data_source_id") == ds_id:
            return {"error": "Cannot delete data source with existing analyses"}

    ds_name = ds["name"]
    del store["data_sources"][ds_id]
    _create_event(store, "data_source", ds_id, ds_name, "deleted")
    return True


def test_data_source_connection(store: dict[str, Any], ds_id: str) -> dict:
    ds = store["data_sources"].get(ds_id)
    if not ds:
        return {"success": False, "message": "Data source not found", "latency_ms": None, "details": None}

    # Simulate connection test
    success = random.random() > 0.2
    latency = random.randint(50, 500)

    if success:
        ds["status"] = "connected"
        ds["updated_at"] = _now()

    return {
        "success": success,
        "message": "Connection successful" if success else "Connection failed",
        "latency_ms": latency if success else None,
        "details": {"version": "1.0"} if success else {"error": "Connection timeout"}
    }


def sync_data_source(store: dict[str, Any], ds_id: str) -> Optional[dict]:
    ds = store["data_sources"].get(ds_id)
    if not ds:
        return None

    if ds["status"] == "syncing":
        return {"error": "Data source is already syncing"}

    ds["status"] = "syncing"
    ds["last_sync_at"] = _now()
    ds["records_count"] = random.randint(1000, 100000)
    ds["status"] = "connected"
    ds["updated_at"] = _now()

    _create_event(store, "data_source", ds_id, ds["name"], "updated", changes={"status": "syncing"})
    return ds


# ==================== ANALYSIS FUNCTIONS ====================

def create_analysis(store: dict[str, Any], data: AnalysisCreate) -> dict:
    ds = store["data_sources"].get(data.data_source_id)
    if not ds:
        return {"error": "Data source not found"}

    analysis_id = str(uuid.uuid4())
    now = _now()

    analysis = {
        "id": analysis_id,
        "name": data.name,
        "description": data.description,
        "analysis_type": data.analysis_type,
        "status": "draft",
        "data_source_id": data.data_source_id,
        "data_source_name": ds["name"],
        "configuration": data.configuration,
        "target_fields": data.target_fields,
        "filters": data.filters,
        "results": None,
        "started_at": None,
        "completed_at": None,
        "duration_ms": None,
        "insights_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store["analyses"][analysis_id] = analysis
    _create_event(store, "analysis", analysis_id, data.name, "created")
    return analysis


def get_analyses(store: dict[str, Any], search: str = None, analysis_type: str = None,
                 status: str = None, data_source_id: str = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["analyses"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]

    if analysis_type:
        items = [i for i in items if i.get("analysis_type") == analysis_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if data_source_id:
        items = [i for i in items if i.get("data_source_id") == data_source_id]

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


def get_analysis_detail(store: dict[str, Any], analysis_id: str) -> Optional[dict]:
    return store["analyses"].get(analysis_id)


def update_analysis(store: dict[str, Any], analysis_id: str, data: AnalysisUpdate) -> Optional[dict]:
    analysis = store["analyses"].get(analysis_id)
    if not analysis:
        return None

    changes = {}
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["analysis_type", "data_source_id"]:
            changes[field] = {"old": analysis.get(field), "new": value}
            analysis[field] = value

    analysis["updated_at"] = _now()
    _create_event(store, "analysis", analysis_id, analysis["name"], "updated", changes=changes)
    return analysis


def delete_analysis(store: dict[str, Any], analysis_id: str) -> bool:
    analysis = store["analyses"].get(analysis_id)
    if not analysis:
        return False

    analysis_name = analysis["name"]

    # Delete related insights
    insight_ids_to_delete = [i_id for i_id, i in store["insights"].items() if i["analysis_id"] == analysis_id]
    for i_id in insight_ids_to_delete:
        del store["insights"][i_id]

    del store["analyses"][analysis_id]
    _create_event(store, "analysis", analysis_id, analysis_name, "deleted")
    return True


def run_analysis(store: dict[str, Any], analysis_id: str) -> Optional[dict]:
    analysis = store["analyses"].get(analysis_id)
    if not analysis:
        return None

    if analysis["status"] not in ["draft", "failed"]:
        return {"error": "Analysis can only be run from draft or failed status"}

    now = _now()
    analysis["status"] = "running"
    analysis["started_at"] = now

    # Simulate completion
    analysis["status"] = "completed"
    analysis["completed_at"] = now + timedelta(seconds=random.randint(5, 60))
    analysis["duration_ms"] = int((analysis["completed_at"] - analysis["started_at"]).total_seconds() * 1000)
    analysis["results"] = {
        "summary": "Analysis completed successfully with key findings",
        "statistics": {"mean": 45.5, "median": 42.0, "std_dev": 12.3},
        "visualizations": [],
        "methodology": "Statistical analysis",
        "confidence_score": random.uniform(0.7, 0.95)
    }
    analysis["updated_at"] = now

    # Generate insights
    _generate_insights(store, analysis_id, analysis["name"])

    _create_event(store, "analysis", analysis_id, analysis["name"], "completed")
    return analysis


def _generate_insights(store: dict[str, Any], analysis_id: str, analysis_name: str):
    insight_types = ["trend", "anomaly", "correlation", "prediction", "recommendation"]
    priorities = ["low", "medium", "high", "critical"]

    num_insights = random.randint(2, 5)
    for i in range(num_insights):
        insight_id = str(uuid.uuid4())
        insight = {
            "id": insight_id,
            "analysis_id": analysis_id,
            "analysis_name": analysis_name,
            "insight_type": random.choice(insight_types),
            "title": f"Insight {i + 1}: Key Finding",
            "summary": f"This insight reveals important patterns in the data for analysis {analysis_name}.",
            "detailed_explanation": "Detailed analysis shows significant trends that warrant attention.",
            "priority": random.choice(priorities),
            "confidence_score": random.uniform(0.6, 0.99),
            "supporting_data": {"data_points": random.randint(100, 10000)},
            "visualizations": [],
            "recommended_actions": ["Review data", "Take action", "Monitor trends"],
            "status": "new",
            "reviewed_at": None,
            "reviewed_by": None,
            "notes": None,
            "created_at": _now()
        }
        store["insights"][insight_id] = insight

    # Update analysis insights count
    analysis = store["analyses"].get(analysis_id)
    if analysis:
        analysis["insights_count"] = num_insights


# ==================== INSIGHT FUNCTIONS ====================

def get_insights(store: dict[str, Any], search: str = None, analysis_id: str = None,
                 insight_type: str = None, priority: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["insights"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or
                 search_lower in str(i.get("summary", "")).lower()]

    if analysis_id:
        items = [i for i in items if i.get("analysis_id") == analysis_id]

    if insight_type:
        items = [i for i in items if i.get("insight_type") == insight_type]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "confidence_score":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "low"), 0), reverse=reverse)
    else:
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


def get_insight(store: dict[str, Any], insight_id: str) -> Optional[dict]:
    return store["insights"].get(insight_id)


def update_insight_status(store: dict[str, Any], insight_id: str, data: InsightStatusUpdate) -> Optional[dict]:
    insight = store["insights"].get(insight_id)
    if not insight:
        return None

    old_status = insight["status"]
    insight["status"] = data.status
    if data.notes:
        insight["notes"] = data.notes

    if data.status in ["reviewed", "actioned", "dismissed"] and old_status != data.status:
        insight["reviewed_at"] = _now()
        insight["reviewed_by"] = "system"

    _create_event(store, "insight", insight_id, insight["title"], "updated",
                  changes={"status": {"old": old_status, "new": data.status}})
    return insight


# ==================== WORKFLOW FUNCTIONS ====================

def create_workflow(store: dict[str, Any], data: WorkflowCreate) -> dict:
    workflow_id = str(uuid.uuid4())
    now = _now()

    steps = []
    for step in data.steps:
        step_dict = step.model_dump()
        if not step_dict.get("id"):
            step_dict["id"] = str(uuid.uuid4())
        steps.append(step_dict)

    trigger_config = data.trigger_config.model_dump() if data.trigger_config else {"trigger_type": "manual"}
    notification_config = data.notification_config.model_dump() if data.notification_config else {
        "on_success": False, "on_failure": True, "channels": []
    }

    workflow = {
        "id": workflow_id,
        "name": data.name,
        "description": data.description,
        "workflow_type": data.workflow_type,
        "status": "draft",
        "steps": steps,
        "steps_count": len(steps),
        "trigger_config": trigger_config,
        "notification_config": notification_config,
        "current_step": None,
        "total_runs": 0,
        "successful_runs": 0,
        "last_run_at": None,
        "next_run_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["workflows"][workflow_id] = workflow
    _create_event(store, "workflow", workflow_id, data.name, "created")
    return workflow


def get_workflows(store: dict[str, Any], search: str = None, status: str = None,
                  workflow_type: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflows"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if workflow_type:
        items = [i for i in items if i.get("workflow_type") == workflow_type]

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


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdate) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None

    changes = {}
    update_data = data.model_dump(exclude_unset=True)

    if "steps" in update_data:
        steps = []
        for step in update_data["steps"]:
            step_dict = step if isinstance(step, dict) else step.model_dump()
            if not step_dict.get("id"):
                step_dict["id"] = str(uuid.uuid4())
            steps.append(step_dict)
        update_data["steps"] = steps
        update_data["steps_count"] = len(steps)

    if "trigger_config" in update_data and update_data["trigger_config"]:
        tc = update_data["trigger_config"]
        update_data["trigger_config"] = tc if isinstance(tc, dict) else tc.model_dump()

    if "notification_config" in update_data and update_data["notification_config"]:
        nc = update_data["notification_config"]
        update_data["notification_config"] = nc if isinstance(nc, dict) else nc.model_dump()

    for field, value in update_data.items():
        if field != "workflow_type":
            changes[field] = {"old": workflow.get(field), "new": value}
            workflow[field] = value

    workflow["updated_at"] = _now()
    _create_event(store, "workflow", workflow_id, workflow["name"], "updated", changes=changes)
    return workflow


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return False

    workflow_name = workflow["name"]
    del store["workflows"][workflow_id]
    _create_event(store, "workflow", workflow_id, workflow_name, "deleted")
    return True


def start_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None

    if workflow["status"] not in ["draft", "paused"]:
        return {"error": "Workflow can only be started from draft or paused status"}

    workflow["status"] = "active"
    workflow["total_runs"] += 1
    workflow["last_run_at"] = _now()
    workflow["updated_at"] = _now()

    _create_event(store, "workflow", workflow_id, workflow["name"], "started")
    return workflow


def pause_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None

    if workflow["status"] != "active":
        return {"error": "Only active workflows can be paused"}

    workflow["status"] = "paused"
    workflow["updated_at"] = _now()

    _create_event(store, "workflow", workflow_id, workflow["name"], "updated", changes={"status": "paused"})
    return workflow


# ==================== MESSAGE FUNCTIONS ====================

def send_message(store: dict[str, Any], data: MessageCreate) -> dict:
    target_agent = store["agents"].get(data.target_agent_id)
    if not target_agent:
        return {"error": "Target agent not found"}

    source_agent = None
    source_agent_name = None
    if data.source_agent_id:
        source_agent = store["agents"].get(data.source_agent_id)
        if not source_agent:
            return {"error": "Source agent not found"}
        source_agent_name = source_agent["name"]

    message_id = str(uuid.uuid4())
    now = _now()

    message = {
        "id": message_id,
        "target_agent_id": data.target_agent_id,
        "target_agent_name": target_agent["name"],
        "source_agent_id": data.source_agent_id,
        "source_agent_name": source_agent_name,
        "message_type": data.message_type,
        "status": "pending",
        "payload": data.payload,
        "response_payload": None,
        "correlation_id": data.correlation_id,
        "priority": data.priority,
        "ttl_seconds": data.ttl_seconds,
        "error_message": None,
        "created_at": now,
        "delivered_at": None,
        "processed_at": None
    }
    store["messages"][message_id] = message
    _create_event(store, "message", message_id, f"Message to {target_agent['name']}", "created")
    return message


def get_messages(store: dict[str, Any], agent_id: str = None, correlation_id: str = None,
                 message_type: str = None, status: str = None,
                 created_after: datetime = None, created_before: datetime = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 50) -> dict:
    items = list(store["messages"].values())

    if agent_id:
        items = [i for i in items if i.get("target_agent_id") == agent_id or i.get("source_agent_id") == agent_id]

    if correlation_id:
        items = [i for i in items if i.get("correlation_id") == correlation_id]

    if message_type:
        items = [i for i in items if i.get("message_type") == message_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if created_after:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= created_after]

    if created_before:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= created_before]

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


def get_message(store: dict[str, Any], message_id: str) -> Optional[dict]:
    return store["messages"].get(message_id)


# ==================== EVENT FUNCTIONS ====================

def get_events(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
               event_type: str = None, created_after: datetime = None,
               created_before: datetime = None, sort_by: str = "created_at",
               order: str = "desc", page: int = 1, page_size: int = 50) -> dict:
    items = list(store["events"].values())

    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]

    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]

    if created_after:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= created_after]

    if created_before:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= created_before]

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


def get_event(store: dict[str, Any], event_id: str) -> Optional[dict]:
    return store["events"].get(event_id)


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    agents = list(store["agents"].values())
    pipelines = list(store["pipelines"].values())
    executions = list(store["executions"].values())
    data_sources = list(store["data_sources"].values())
    analyses = list(store["analyses"].values())
    workflows = list(store["workflows"].values())
    insights = list(store["insights"].values())

    today = _now().date()
    completed_today = sum(1 for e in executions if e.get("completed_at") and
                          e["completed_at"].date() == today and e["status"] == "completed")
    failed_today = sum(1 for e in executions if e.get("completed_at") and
                       e["completed_at"].date() == today and e["status"] == "failed")

    running_executions = sum(1 for e in executions if e["status"] == "running")
    failed_rate = failed_today / max(completed_today + failed_today, 1)

    if failed_rate > 0.3:
        system_health = "unhealthy"
    elif failed_rate > 0.1:
        system_health = "degraded"
    else:
        system_health = "healthy"

    return {
        "total_agents": len(agents),
        "active_agents": sum(1 for a in agents if a["status"] == "active"),
        "busy_agents": sum(1 for a in agents if a["status"] == "busy"),
        "total_pipelines": len(pipelines),
        "active_pipelines": sum(1 for p in pipelines if p["status"] == "active"),
        "running_executions": running_executions,
        "completed_today": completed_today,
        "failed_today": failed_today,
        "total_data_sources": len(data_sources),
        "connected_data_sources": sum(1 for ds in data_sources if ds["status"] == "connected"),
        "total_analyses": len(analyses),
        "active_workflows": sum(1 for w in workflows if w["status"] == "active"),
        "new_insights": sum(1 for i in insights if i["status"] == "new"),
        "system_health": system_health
    }


def get_dashboard_activity(store: dict[str, Any], limit: int = 10) -> dict:
    events = list(store["events"].values())
    events.sort(key=lambda e: e.get("created_at") or datetime.min, reverse=True)
    events = events[:limit]

    activity_items = []
    for event in events:
        activity_items.append({
            "id": event["id"],
            "activity_type": event["event_type"],
            "title": f"{event['entity_type'].title()} {event['event_type']}",
            "description": f"{event['entity_name']} was {event['event_type']}",
            "entity_type": event["entity_type"],
            "entity_id": event["entity_id"],
            "timestamp": event["created_at"]
        })

    return {"items": activity_items}


def get_dashboard_performance(store: dict[str, Any], time_range: str = "24h") -> dict:
    executions = list(store["executions"].values())

    completed = [e for e in executions if e["status"] == "completed" and e.get("duration_ms")]
    total = len(executions)
    successful = len([e for e in executions if e["status"] == "completed"])

    avg_execution_time = sum(e["duration_ms"] for e in completed) / max(len(completed), 1)
    success_rate = successful / max(total, 1)

    hours_map = {"1h": 1, "24h": 24, "7d": 168, "30d": 720}
    hours = hours_map.get(time_range, 24)
    throughput = total / max(hours, 1)

    time_series = []
    now = _now()
    for i in range(min(24, hours)):
        time_series.append({
            "timestamp": now - timedelta(hours=i),
            "value": random.uniform(50, 200)
        })

    return {
        "time_range": time_range,
        "avg_execution_time_ms": avg_execution_time,
        "avg_agent_response_time_ms": random.uniform(50, 500),
        "total_executions": total,
        "success_rate": success_rate,
        "throughput_per_hour": throughput,
        "cpu_utilization": random.uniform(20, 80),
        "memory_utilization": random.uniform(30, 70),
        "message_queue_depth": len([m for m in store["messages"].values() if m["status"] == "pending"]),
        "time_series": time_series
    }


# ==================== SETTINGS FUNCTIONS ====================

def get_settings(store: dict[str, Any]) -> dict:
    if not store["settings"]:
        # Create default settings
        settings_id = str(uuid.uuid4())
        settings = {
            "id": settings_id,
            "organization_name": "Multi-Agent Platform",
            "default_autonomy_level": "medium",
            "max_concurrent_executions": 100,
            "default_timeout_seconds": 3600,
            "enable_auto_scaling": True,
            "retention_days": 90,
            "notification_settings": {"on_success": False, "on_failure": True, "channels": []},
            "security_settings": {
                "require_mfa": False,
                "session_timeout_minutes": 60,
                "ip_whitelist": [],
                "audit_retention_days": 90
            },
            "updated_at": _now()
        }
        store["settings"][settings_id] = settings
        return settings

    return list(store["settings"].values())[0]


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = get_settings(store)

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            if field in ["notification_settings", "security_settings"]:
                settings[field] = value if isinstance(value, dict) else value.model_dump()
            else:
                settings[field] = value

    settings["updated_at"] = _now()
    _create_event(store, "settings", settings["id"], "System Settings", "updated")
    return settings


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["agents"]:
        return  # Already seeded

    # Create Agents
    agents_data = [
        AgentCreate(name="Data Orchestrator", description="Main orchestration agent for data pipelines",
                    agent_type="orchestrator", capabilities=["scheduling", "coordination", "monitoring"],
                    autonomy_level="high", max_concurrent_tasks=10),
        AgentCreate(name="Financial Analyst", description="Specialized in financial data analysis",
                    agent_type="analyst", capabilities=["financial_analysis", "reporting", "forecasting"],
                    autonomy_level="medium", max_concurrent_tasks=5),
        AgentCreate(name="ML Specialist", description="Machine learning and predictive modeling specialist",
                    agent_type="specialist", capabilities=["ml_training", "prediction", "model_evaluation"],
                    autonomy_level="high", max_concurrent_tasks=3),
        AgentCreate(name="Task Coordinator", description="Coordinates tasks between multiple agents",
                    agent_type="coordinator", capabilities=["task_distribution", "load_balancing"],
                    autonomy_level="medium", max_concurrent_tasks=8),
    ]

    agent_ids = []
    for agent_data in agents_data:
        agent = create_agent(store, agent_data)
        if agent:
            agent_ids.append(agent["id"])

    # Create Data Sources
    ds_data = [
        DataSourceCreate(name="Sales Database", description="Primary sales transaction database",
                         source_type="postgresql",
                         connection_config={"host": "db.example.com", "port": 5432, "database": "sales"},
                         sync_schedule="0 */6 * * *"),
        DataSourceCreate(name="Customer API", description="External customer data API",
                         source_type="api",
                         connection_config={"url": "https://api.example.com/customers", "auth": "bearer"},
                         sync_schedule="0 0 * * *"),
        DataSourceCreate(name="Event Stream", description="Real-time event data from Kafka",
                         source_type="kafka",
                         connection_config={"brokers": ["kafka1:9092", "kafka2:9092"], "topic": "events"}),
    ]

    ds_ids = []
    for ds in ds_data:
        data_source = create_data_source(store, ds)
        if data_source:
            ds_ids.append(data_source["id"])
            # Set some as connected
            data_source["status"] = "connected"
            data_source["records_count"] = random.randint(10000, 500000)

    # Create Pipelines
    if agent_ids:
        pipelines_data = [
            PipelineCreate(name="Daily Sales Analysis", description="Analyzes daily sales data and generates reports",
                           pipeline_type="analysis",
                           stages=[
                               {"name": "Data Ingestion", "stage_type": "data_ingestion",
                                "configuration": {"source": "sales_db"}},
                               {"name": "Transform", "stage_type": "transformation",
                                "configuration": {"aggregations": ["sum", "avg"]}},
                               {"name": "Analyze", "stage_type": "analysis",
                                "configuration": {"type": "trend"}},
                               {"name": "Output", "stage_type": "output",
                                "configuration": {"format": "dashboard"}}
                           ],
                           schedule="0 6 * * *", timeout_seconds=7200,
                           assigned_agents=[agent_ids[0]] if agent_ids else []),
            PipelineCreate(name="Customer ETL Pipeline", description="ETL pipeline for customer data",
                           pipeline_type="etl",
                           stages=[
                               {"name": "Extract", "stage_type": "data_ingestion",
                                "configuration": {"source": "api"}},
                               {"name": "Transform", "stage_type": "transformation",
                                "configuration": {"normalize": True}},
                               {"name": "Validate", "stage_type": "validation",
                                "configuration": {"rules": ["not_null", "unique_id"]}},
                               {"name": "Load", "stage_type": "output",
                                "configuration": {"destination": "warehouse"}}
                           ],
                           schedule="0 2 * * *", timeout_seconds=3600,
                           assigned_agents=[agent_ids[1]] if len(agent_ids) > 1 else []),
            PipelineCreate(name="Real-time Monitoring", description="Monitors system health metrics",
                           pipeline_type="monitoring",
                           stages=[
                               {"name": "Collect Metrics", "stage_type": "data_ingestion",
                                "configuration": {"interval": 60}},
                               {"name": "Analyze Anomalies", "stage_type": "analysis",
                                "configuration": {"threshold": 0.95}}
                           ],
                           timeout_seconds=300,
                           assigned_agents=[agent_ids[0]] if agent_ids else []),
        ]

        pipeline_ids = []
        for p_data in pipelines_data:
            pipeline = create_pipeline(store, p_data)
            if pipeline and not isinstance(pipeline, dict) or not pipeline.get("error"):
                pipeline["status"] = "active"
                pipeline_ids.append(pipeline["id"])

        # Create some executions
        if pipeline_ids:
            for p_id in pipeline_ids[:2]:
                for i in range(3):
                    execution = execute_pipeline(store, p_id, PipelineExecuteRequest(
                        parameters={"run_number": i + 1},
                        priority=random.choice(["low", "normal", "high"])
                    ))
                    if execution and not isinstance(execution, dict):
                        execution["status"] = random.choice(["completed", "completed", "failed"])
                        execution["completed_at"] = _now()
                        if execution["started_at"]:
                            execution["duration_ms"] = random.randint(5000, 300000)

    # Create Analyses
    if ds_ids:
        analyses_data = [
            AnalysisCreate(name="Quarterly Revenue Analysis", description="Q4 revenue trend analysis",
                           analysis_type="descriptive", data_source_id=ds_ids[0],
                           configuration={"period": "quarterly"},
                           target_fields=["revenue", "quantity", "profit_margin"]),
            AnalysisCreate(name="Customer Churn Prediction", description="Predict customer churn probability",
                           analysis_type="predictive", data_source_id=ds_ids[1] if len(ds_ids) > 1 else ds_ids[0],
                           configuration={"model": "random_forest"},
                           target_fields=["customer_id", "activity_score", "tenure"]),
            AnalysisCreate(name="Sales Anomaly Detection", description="Detect unusual sales patterns",
                           analysis_type="diagnostic", data_source_id=ds_ids[0],
                           configuration={"sensitivity": 0.95},
                           target_fields=["daily_sales", "returns"]),
        ]

        for a_data in analyses_data:
            analysis = create_analysis(store, a_data)
            if analysis and not analysis.get("error"):
                # Run some analyses
                if random.random() > 0.3:
                    run_analysis(store, analysis["id"])

    # Create Workflows
    workflows_data = [
        WorkflowCreate(name="Customer Analytics Workflow",
                       description="End-to-end customer analytics process",
                       workflow_type="customer_analytics",
                       steps=[
                           {"name": "Data Collection", "step_type": "pipeline",
                            "configuration": {"pipeline": "etl"}},
                           {"name": "Analysis", "step_type": "analysis",
                            "configuration": {"type": "segmentation"}},
                           {"name": "Notify", "step_type": "notification",
                            "configuration": {"channel": "email"}}
                       ],
                       trigger_config=TriggerConfig(trigger_type="scheduled", schedule="0 8 * * 1"),
                       notification_config=NotificationConfig(on_success=True, on_failure=True,
                                                              channels=["email", "slack"])),
        WorkflowCreate(name="Financial Reporting Workflow",
                       description="Monthly financial report generation",
                       workflow_type="financial_analysis",
                       steps=[
                           {"name": "Data Prep", "step_type": "pipeline",
                            "configuration": {"pipeline": "financial_etl"}},
                           {"name": "Generate Report", "step_type": "analysis",
                            "configuration": {"format": "pdf"}}
                       ],
                       trigger_config=TriggerConfig(trigger_type="scheduled", schedule="0 0 1 * *")),
    ]

    for w_data in workflows_data:
        workflow = create_workflow(store, w_data)
        if workflow:
            workflow["status"] = "active"
            workflow["total_runs"] = random.randint(5, 20)
            workflow["successful_runs"] = workflow["total_runs"] - random.randint(0, 3)

    # Create Messages
    if agent_ids and len(agent_ids) >= 2:
        messages_data = [
            MessageCreate(target_agent_id=agent_ids[1], source_agent_id=agent_ids[0],
                          message_type="task_assignment",
                          payload={"task": "analyze_sales", "priority": "high"},
                          priority="high"),
            MessageCreate(target_agent_id=agent_ids[0], source_agent_id=agent_ids[1],
                          message_type="status_update",
                          payload={"status": "completed", "results": "success"}),
            MessageCreate(target_agent_id=agent_ids[2] if len(agent_ids) > 2 else agent_ids[0],
                          message_type="query",
                          payload={"question": "model_status"},
                          priority="normal"),
        ]

        for m_data in messages_data:
            message = send_message(store, m_data)
            if message and not message.get("error"):
                message["status"] = random.choice(["delivered", "processed"])
                message["delivered_at"] = _now()

    # Initialize settings
    get_settings(store)