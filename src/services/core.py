"""Core business logic using in-memory store."""
import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    AgentCreate, AgentUpdate,
    PipelineCreate, PipelineUpdate,
    ExecutePipelineRequest,
    DataSourceCreate, DataSourceUpdate,
    AnalysisCreate, AnalysisUpdate,
    InsightStatusUpdate,
    WorkflowCreate, WorkflowUpdate, ExecuteWorkflowRequest,
    ModelCreate, ModelUpdate, TrainModelRequest,
    SettingsUpdate,
)
from src.database import get_store


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "agent_type": data.agent_type,
        "status": "idle",
        "autonomy_level": data.autonomy_level,
        "capabilities": data.capabilities or [],
        "configuration": data.configuration or {},
        "max_concurrent_tasks": data.max_concurrent_tasks,
        "current_tasks": 0,
        "tasks_completed": 0,
        "tasks_failed": 0,
        "avg_response_time_ms": None,
        "last_active_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store["agents"].get(agent_id)


def list_agents(store: dict[str, Any], search: str = None, agent_type: str = None,
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    record = store["agents"].get(agent_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    return True


def get_agent_metrics(store: dict[str, Any], agent_id: str, time_range: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Generate sample metrics
    now = _now()
    timeline = []
    for i in range(12):
        timeline.append({
            "timestamp": now - timedelta(hours=i * 2),
            "tasks": random.randint(5, 25),
            "latency_ms": random.uniform(50, 200),
            "errors": random.randint(0, 2),
        })
    
    return {
        "agent_id": agent_id,
        "time_range": time_range,
        "tasks_completed": agent.get("tasks_completed", 0),
        "tasks_failed": agent.get("tasks_failed", 0),
        "avg_latency_ms": agent.get("avg_response_time_ms") or random.uniform(100, 300),
        "p95_latency_ms": random.uniform(200, 400),
        "p99_latency_ms": random.uniform(400, 600),
        "error_rate": random.uniform(0.01, 0.05),
        "cpu_usage_avg": random.uniform(20, 60),
        "memory_usage_avg": random.uniform(30, 70),
        "timeline": timeline,
    }


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    steps = [step.model_dump() for step in data.steps]
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": "draft",
        "trigger_type": data.trigger_type,
        "schedule": data.schedule,
        "steps": steps,
        "input_schema": data.input_schema or {},
        "output_schema": data.output_schema or {},
        "timeout_seconds": data.timeout_seconds,
        "run_count": 0,
        "success_count": 0,
        "failure_count": 0,
        "last_run_at": None,
        "next_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["pipelines"][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store["pipelines"].get(pipeline_id)


def list_pipelines(store: dict[str, Any], search: str = None, status: str = None,
                   trigger_type: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["pipelines"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if trigger_type:
        items = [i for i in items if i.get("trigger_type") == trigger_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store["pipelines"].get(pipeline_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> bool:
    if pipeline_id not in store["pipelines"]:
        return False
    # Cascade delete executions
    exec_ids_to_delete = [eid for eid, e in store["executions"].items() if e.get("pipeline_id") == pipeline_id]
    for eid in exec_ids_to_delete:
        del store["executions"][eid]
    del store["pipelines"][pipeline_id]
    return True


def execute_pipeline(store: dict[str, Any], pipeline_id: str, data: Optional[ExecutePipelineRequest]) -> Optional[dict]:
    pipeline = store["pipelines"].get(pipeline_id)
    if not pipeline:
        return None
    
    if pipeline.get("status") != "active":
        return {"error": "Pipeline must be active to execute"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "pipeline_id": pipeline_id,
        "pipeline_name": pipeline.get("name"),
        "status": "pending",
        "priority": data.priority if data else "normal",
        "input_parameters": data.input_parameters if data else {},
        "output_data": None,
        "step_results": [],
        "started_at": now,
        "completed_at": None,
        "duration_ms": None,
        "error_message": None,
        "created_at": now,
    }
    store["executions"][record_id] = record
    
    # Update pipeline stats
    pipeline["run_count"] = pipeline.get("run_count", 0) + 1
    pipeline["last_run_at"] = now
    
    return record


# Execution functions
def list_executions(store: dict[str, Any], pipeline_id: str = None, status: str = None,
                    priority: str = None, started_after: datetime = None, started_before: datetime = None,
                    sort_by: str = "started_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["executions"].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if started_after:
        items = [i for i in items if i.get("started_at") and i["started_at"] >= started_after]
    
    if started_before:
        items = [i for i in items if i.get("started_at") and i["started_at"] <= started_before]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store["executions"].get(execution_id)


def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    record = store["executions"].get(execution_id)
    if not record:
        return None
    
    if record.get("status") not in ["pending", "running"]:
        return {"error": "Can only cancel pending or running executions"}
    
    record["status"] = "cancelled"
    record["completed_at"] = _now()
    if record.get("started_at"):
        record["duration_ms"] = int((record["completed_at"] - record["started_at"]).total_seconds() * 1000)
    
    return record


def get_execution_logs(store: dict[str, Any], execution_id: str, level: str = None,
                       agent_id: str = None, page: int = 1, page_size: int = 100) -> Optional[dict]:
    execution = store["executions"].get(execution_id)
    if not execution:
        return None
    
    items = [log for log in store["execution_logs"].values() if log.get("execution_id") == execution_id]
    
    if level:
        items = [i for i in items if i.get("level") == level]
    
    if agent_id:
        items = [i for i in items if i.get("agent_id") == agent_id]
    
    items.sort(key=lambda i: i.get("timestamp") or "", reverse=True)
    
    return _paginate(items, page, page_size)


# Data Source functions
def create_data_source(store: dict[str, Any], data: DataSourceCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "source_type": data.source_type,
        "status": "disconnected",
        "connection_config": data.connection_config,
        "schema_config": data.schema_config or {},
        "sync_frequency": data.sync_frequency,
        "record_count": None,
        "last_sync_at": None,
        "tags": data.tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["data_sources"][record_id] = record
    return record


def get_data_source(store: dict[str, Any], data_source_id: str) -> Optional[dict]:
    return store["data_sources"].get(data_source_id)


def list_data_sources(store: dict[str, Any], search: str = None, source_type: str = None,
                      status: str = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["data_sources"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower() or
                 any(search_lower in str(tag).lower() for tag in i.get("tags", []))]
    
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_data_source(store: dict[str, Any], data_source_id: str, data: DataSourceUpdate) -> Optional[dict]:
    record = store["data_sources"].get(data_source_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_data_source(store: dict[str, Any], data_source_id: str) -> Optional[Any]:
    if data_source_id not in store["data_sources"]:
        return None
    
    # Check if any analysis references this data source
    for analysis in store["analyses"].values():
        if analysis.get("data_source_id") == data_source_id:
            return {"error": "Data source is in use by an analysis"}
    
    del store["data_sources"][data_source_id]
    return True


def test_data_source_connection(store: dict[str, Any], data_source_id: str) -> Optional[dict]:
    data_source = store["data_sources"].get(data_source_id)
    if not data_source:
        return None
    
    # Simulate connection test
    success = random.random() > 0.1
    latency = random.randint(10, 200)
    
    return {
        "success": success,
        "latency_ms": latency,
        "message": "Connection successful" if success else "Connection failed",
        "tested_at": _now(),
    }


def sync_data_source(store: dict[str, Any], data_source_id: str) -> Optional[dict]:
    data_source = store["data_sources"].get(data_source_id)
    if not data_source:
        return None
    
    if data_source.get("status") == "syncing":
        return {"error": "Data source is already syncing"}
    
    sync_id = str(uuid.uuid4())
    now = _now()
    
    # Update data source status
    data_source["status"] = "syncing"
    data_source["last_sync_at"] = now
    data_source["record_count"] = random.randint(1000, 100000)
    
    return {
        "sync_id": sync_id,
        "status": "syncing",
        "started_at": now,
    }


# Analysis functions
def create_analysis(store: dict[str, Any], data: AnalysisCreate) -> dict:
    # Verify data source exists
    if data.data_source_id not in store["data_sources"]:
        return {"error": "Data source not found"}
    
    data_source = store["data_sources"][data.data_source_id]
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "analysis_type": data.analysis_type,
        "status": "draft",
        "data_source_id": data.data_source_id,
        "data_source_name": data_source.get("name"),
        "configuration": data.configuration or {},
        "results": None,
        "summary": None,
        "auto_generate_insights": data.auto_generate_insights,
        "insights_count": 0,
        "started_at": None,
        "completed_at": None,
        "duration_ms": None,
        "created_at": now,
        "updated_at": now,
    }
    store["analyses"][record_id] = record
    return record


def get_analysis(store: dict[str, Any], analysis_id: str) -> Optional[dict]:
    return store["analyses"].get(analysis_id)


def get_analysis_detail(store: dict[str, Any], analysis_id: str) -> Optional[dict]:
    analysis = store["analyses"].get(analysis_id)
    if not analysis:
        return None
    
    # Get related insights
    insights = [i for i in store["insights"].values() if i.get("analysis_id") == analysis_id]
    
    return {
        **analysis,
        "insights": insights,
    }


def list_analyses(store: dict[str, Any], search: str = None, analysis_type: str = None,
                  status: str = None, data_source_id: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["analyses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if analysis_type:
        items = [i for i in items if i.get("analysis_type") == analysis_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if data_source_id:
        items = [i for i in items if i.get("data_source_id") == data_source_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_analysis(store: dict[str, Any], analysis_id: str, data: AnalysisUpdate) -> Optional[dict]:
    record = store["analyses"].get(analysis_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_analysis(store: dict[str, Any], analysis_id: str) -> bool:
    if analysis_id not in store["analyses"]:
        return False
    # Cascade delete insights
    insight_ids_to_delete = [iid for iid, i in store["insights"].items() if i.get("analysis_id") == analysis_id]
    for iid in insight_ids_to_delete:
        del store["insights"][iid]
    del store["analyses"][analysis_id]
    return True


def run_analysis(store: dict[str, Any], analysis_id: str) -> Optional[dict]:
    record = store["analyses"].get(analysis_id)
    if not record:
        return None
    
    now = _now()
    record["status"] = "running"
    record["started_at"] = now
    record["updated_at"] = now
    
    # Simulate completing analysis
    record["status"] = "completed"
    record["completed_at"] = now + timedelta(seconds=random.randint(5, 30))
    record["duration_ms"] = random.randint(5000, 30000)
    record["results"] = {
        "summary_statistics": {"mean": 45.6, "median": 42.0, "std_dev": 12.3},
        "correlations": [{"field_a": "sales", "field_b": "marketing", "value": 0.78}],
    }
    record["summary"] = "Analysis completed successfully with significant correlations found."
    
    # Generate insights if auto_generate_insights is true
    if record.get("auto_generate_insights"):
        _generate_insights(store, analysis_id)
    
    return record


def _generate_insights(store: dict[str, Any], analysis_id: str) -> None:
    analysis = store["analyses"].get(analysis_id)
    if not analysis:
        return
    
    insight_types = ["trend", "anomaly", "correlation", "prediction", "recommendation"]
    severities = ["low", "medium", "high", "critical"]
    
    for i in range(random.randint(2, 5)):
        insight_id = str(uuid.uuid4())
        now = _now()
        insight = {
            "id": insight_id,
            "analysis_id": analysis_id,
            "insight_type": random.choice(insight_types),
            "title": f"Insight #{i+1}: {random.choice(['Revenue Growth', 'Cost Reduction', 'User Engagement', 'Market Trend'])}",
            "description": f"Analysis reveals significant pattern in data requiring attention.",
            "severity": random.choice(severities),
            "confidence_score": round(random.uniform(0.6, 0.99), 2),
            "status": "new",
            "data_points": {"value": random.uniform(10, 100), "change_percent": random.uniform(-20, 30)},
            "visualization": None,
            "recommendations": ["Review data", "Take action", "Monitor trends"],
            "related_insights": [],
            "notes": None,
            "created_at": now,
            "updated_at": now,
        }
        store["insights"][insight_id] = insight
    
    analysis["insights_count"] = len([i for i in store["insights"].values() if i.get("analysis_id") == analysis_id])


# Insight functions
def list_insights(store: dict[str, Any], search: str = None, analysis_id: str = None,
                  insight_type: str = None, severity: str = None, status: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["insights"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if analysis_id:
        items = [i for i in items if i.get("analysis_id") == analysis_id]
    
    if insight_type:
        items = [i for i in items if i.get("insight_type") == insight_type]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "confidence_score":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_insight(store: dict[str, Any], insight_id: str) -> Optional[dict]:
    return store["insights"].get(insight_id)


def get_insight_detail(store: dict[str, Any], insight_id: str) -> Optional[dict]:
    insight = store["insights"].get(insight_id)
    if not insight:
        return None
    
    analysis = store["analyses"].get(insight.get("analysis_id"))
    
    return {
        **insight,
        "analysis_name": analysis.get("name") if analysis else None,
    }


def update_insight_status(store: dict[str, Any], insight_id: str, data: InsightStatusUpdate) -> Optional[dict]:
    record = store["insights"].get(insight_id)
    if not record:
        return None
    record["status"] = data.status
    if data.notes is not None:
        record["notes"] = data.notes
    record["updated_at"] = _now()
    return record


# Workflow functions
def create_workflow(store: dict[str, Any], data: WorkflowCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    nodes = [node.model_dump() for node in data.nodes]
    edges = [edge.model_dump() for edge in data.edges] if data.edges else []
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": "draft",
        "workflow_type": data.workflow_type,
        "nodes": nodes,
        "edges": edges,
        "input_schema": data.input_schema or {},
        "output_schema": data.output_schema or {},
        "node_count": len(nodes),
        "run_count": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["workflows"][record_id] = record
    return record


def get_workflow(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def get_workflow_detail(store: dict[str, Any], workflow_id: str) -> Optional[dict]:
    return store["workflows"].get(workflow_id)


def list_workflows(store: dict[str, Any], search: str = None, status: str = None,
                   workflow_type: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["workflows"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if workflow_type:
        items = [i for i in items if i.get("workflow_type") == workflow_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_workflow(store: dict[str, Any], workflow_id: str, data: WorkflowUpdate) -> Optional[dict]:
    record = store["workflows"].get(workflow_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    if data.nodes is not None:
        record["node_count"] = len(data.nodes)
    record["updated_at"] = _now()
    return record


def delete_workflow(store: dict[str, Any], workflow_id: str) -> bool:
    if workflow_id not in store["workflows"]:
        return False
    # Cascade delete workflow executions
    exec_ids_to_delete = [eid for eid, e in store["workflow_executions"].items() if e.get("workflow_id") == workflow_id]
    for eid in exec_ids_to_delete:
        del store["workflow_executions"][eid]
    del store["workflows"][workflow_id]
    return True


def execute_workflow(store: dict[str, Any], workflow_id: str, data: Optional[ExecuteWorkflowRequest]) -> Optional[dict]:
    workflow = store["workflows"].get(workflow_id)
    if not workflow:
        return None
    
    if workflow.get("status") != "active":
        return {"error": "Workflow must be active to execute"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "workflow_id": workflow_id,
        "status": "pending",
        "input_data": data.input_data if data else {},
        "output_data": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store["workflow_executions"][record_id] = record
    
    # Update workflow stats
    workflow["run_count"] = workflow.get("run_count", 0) + 1
    workflow["last_run_at"] = now
    
    return record


# Model functions
def create_model(store: dict[str, Any], data: ModelCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "model_type": data.model_type,
        "algorithm": data.algorithm,
        "status": "training",
        "version": "1.0.0",
        "hyperparameters": data.hyperparameters or {},
        "feature_columns": data.feature_columns or [],
        "target_column": data.target_column,
        "metrics": None,
        "accuracy": None,
        "training_duration_ms": None,
        "training_history": [],
        "last_trained_at": None,
        "last_used_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["models"][record_id] = record
    return record


def get_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    return store["models"].get(model_id)


def get_model_detail(store: dict[str, Any], model_id: str) -> Optional[dict]:
    model = store["models"].get(model_id)
    if not model:
        return None
    
    return {
        **model,
        "metrics": model.get("metrics") or {
            "accuracy": model.get("accuracy"),
            "precision": None,
            "recall": None,
            "f1_score": None,
            "mse": None,
            "mae": None,
        },
    }


def list_models(store: dict[str, Any], search: str = None, model_type: str = None,
                status: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["models"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if model_type:
        items = [i for i in items if i.get("model_type") == model_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "accuracy":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def update_model(store: dict[str, Any], model_id: str, data: ModelUpdate) -> Optional[dict]:
    record = store["models"].get(model_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_model(store: dict[str, Any], model_id: str) -> Optional[Any]:
    model = store["models"].get(model_id)
    if not model:
        return None
    
    if model.get("status") == "deployed":
        return {"error": "Cannot delete a deployed model"}
    
    del store["models"][model_id]
    return True


def train_model(store: dict[str, Any], model_id: str, data: TrainModelRequest) -> Optional[dict]:
    model = store["models"].get(model_id)
    if not model:
        return None
    
    # Verify data source exists
    if data.data_source_id not in store["data_sources"]:
        return {"error": "Data source not found"}
    
    now = _now()
    model["status"] = "training"
    model["updated_at"] = now
    
    # Simulate training completion
    accuracy = round(random.uniform(0.75, 0.98), 4)
    duration = random.randint(5000, 60000)
    
    # Increment version
    version_parts = model.get("version", "1.0.0").split(".")
    version_parts[-1] = str(int(version_parts[-1]) + 1)
    new_version = ".".join(version_parts)
    
    model["status"] = "ready"
    model["version"] = new_version
    model["accuracy"] = accuracy
    model["training_duration_ms"] = duration
    model["last_trained_at"] = now
    model["training_history"].append({
        "version": new_version,
        "trained_at": now,
        "accuracy": accuracy,
        "data_source_id": data.data_source_id,
    })
    model["metrics"] = {
        "accuracy": accuracy,
        "precision": round(random.uniform(0.7, 0.95), 4),
        "recall": round(random.uniform(0.7, 0.95), 4),
        "f1_score": round(random.uniform(0.7, 0.95), 4),
        "mse": None,
        "mae": None,
    }
    
    return model


def deploy_model(store: dict[str, Any], model_id: str) -> Optional[dict]:
    model = store["models"].get(model_id)
    if not model:
        return None
    
    if model.get("status") != "ready":
        return {"error": "Model must be ready to deploy"}
    
    model["status"] = "deployed"
    model["updated_at"] = _now()
    
    return model


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], time_range: str) -> dict:
    agents = list(store["agents"].values())
    pipelines = list(store["pipelines"].values())
    analyses = list(store["analyses"].values())
    insights = list(store["insights"].values())
    executions = list(store["executions"].values())
    
    now = _now()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # Agent stats
    active_agents = len([a for a in agents if a.get("status") == "active"])
    idle_agents = len([a for a in agents if a.get("status") == "idle"])
    error_agents = len([a for a in agents if a.get("status") == "error"])
    
    # Pipeline stats
    active_pipelines = len([p for p in pipelines if p.get("status") == "active"])
    executions_today = len([e for e in executions if e.get("created_at") and e["created_at"] >= today_start])
    successful_execs = len([e for e in executions if e.get("status") == "completed"])
    total_execs = len(executions)
    success_rate = (successful_execs / total_execs * 100) if total_execs > 0 else 0
    
    # Analysis stats
    completed_today = len([a for a in analyses if a.get("completed_at") and a["completed_at"] >= today_start])
    running_analyses = len([a for a in analyses if a.get("status") == "running"])
    
    # Insight stats
    new_today = len([i for i in insights if i.get("created_at") and i["created_at"] >= today_start])
    critical_insights = len([i for i in insights if i.get("severity") == "critical"])
    acknowledged_insights = len([i for i in insights if i.get("status") == "acknowledged"])
    
    # Performance metrics
    analysis_durations = [a.get("duration_ms", 0) for a in analyses if a.get("duration_ms")]
    avg_analysis_time = sum(analysis_durations) / len(analysis_durations) if analysis_durations else 0
    
    agent_response_times = [a.get("avg_response_time_ms", 0) for a in agents if a.get("avg_response_time_ms")]
    avg_agent_response = sum(agent_response_times) / len(agent_response_times) if agent_response_times else 150
    
    return {
        "time_range": time_range,
        "agents": {
            "total": len(agents),
            "active": active_agents,
            "idle": idle_agents,
            "error": error_agents,
        },
        "pipelines": {
            "total": len(pipelines),
            "active": active_pipelines,
            "executions_today": executions_today,
            "success_rate": round(success_rate, 2),
        },
        "analyses": {
            "total": len(analyses),
            "completed_today": completed_today,
            "running": running_analyses,
        },
        "insights": {
            "total": len(insights),
            "new_today": new_today,
            "critical": critical_insights,
            "acknowledged": acknowledged_insights,
        },
        "performance": {
            "avg_analysis_time_ms": round(avg_analysis_time, 2),
            "avg_agent_response_ms": round(avg_agent_response, 2),
            "system_uptime_percent": 99.9,
        },
    }


def get_agent_activity(store: dict[str, Any], time_range: str, agent_type: str = None) -> dict:
    now = _now()
    timeline = []
    
    hours = {"1h": 1, "6h": 6, "24h": 24, "7d": 168}.get(time_range, 24)
    intervals = min(hours, 24)
    
    for i in range(intervals):
        timeline.append({
            "timestamp": now - timedelta(hours=i),
            "active_agents": random.randint(3, 10),
            "tasks_processed": random.randint(10, 50),
            "avg_latency_ms": random.uniform(50, 200),
        })
    
    return {"timeline": timeline}


def get_system_health(store: dict[str, Any]) -> dict:
    now = _now()
    
    components = [
        {"name": "API Server", "status": "healthy", "latency_ms": random.uniform(5, 20), "message": None},
        {"name": "In-Memory Store", "status": "healthy", "latency_ms": random.uniform(1, 5), "message": None},
        {"name": "Agent Orchestrator", "status": "healthy", "latency_ms": random.uniform(10, 30), "message": None},
        {"name": "Task Queue", "status": "healthy", "latency_ms": random.uniform(5, 15), "message": None},
    ]
    
    overall_status = "healthy"
    if any(c["status"] == "unhealthy" for c in components):
        overall_status = "unhealthy"
    elif any(c["status"] == "degraded" for c in components):
        overall_status = "degraded"
    
    return {
        "status": overall_status,
        "components": components,
        "metrics": {
            "cpu_usage": random.uniform(20, 60),
            "memory_usage": random.uniform(30, 70),
            "disk_usage": random.uniform(40, 60),
            "active_connections": random.randint(5, 50),
        },
        "checked_at": now,
    }


# Event functions
def list_events(store: dict[str, Any], event_type: str = None, source_type: str = None,
                source_id: str = None, severity: str = None, since: datetime = None,
                until: datetime = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["events"].values())
    
    if event_type:
        items = [i for i in items if i.get("event_type") == event_type]
    
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]
    
    if source_id:
        items = [i for i in items if i.get("source_id") == source_id]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if since:
        items = [i for i in items if i.get("timestamp") and i["timestamp"] >= since]
    
    if until:
        items = [i for i in items if i.get("timestamp") and i["timestamp"] <= until]
    
    items.sort(key=lambda i: i.get("timestamp") or "", reverse=True)
    
    return _paginate(items, page, page_size)


# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    settings = store.get("settings", {})
    
    return {
        "general": settings.get("general", {
            "system_name": "Agent Analytics Platform",
            "timezone": "UTC",
            "date_format": "YYYY-MM-DD",
            "default_page_size": 20,
        }),
        "agents": settings.get("agents", {
            "default_autonomy_level": "supervised",
            "max_concurrent_tasks_per_agent": 5,
            "task_timeout_seconds": 300,
            "retry_policy": {
                "max_retries": 3,
                "retry_delay_seconds": 10,
            },
        }),
        "notifications": settings.get("notifications", {
            "email_enabled": False,
            "slack_enabled": False,
            "webhook_url": None,
            "alert_thresholds": {
                "error_rate_percent": 5.0,
                "latency_ms": 1000,
            },
        }),
        "data_retention": settings.get("data_retention", {
            "execution_logs_days": 30,
            "events_days": 90,
            "insights_days": 365,
        }),
    }


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    current_settings = get_settings(store)
    
    if data.general is not None:
        current_settings["general"].update(data.general)
    
    if data.agents is not None:
        current_settings["agents"].update(data.agents)
    
    if data.notifications is not None:
        current_settings["notifications"].update(data.notifications)
    
    if data.data_retention is not None:
        current_settings["data_retention"].update(data.data_retention)
    
    # Store updated settings
    for key, value in current_settings.items():
        store["settings"][key] = value
    
    return current_settings


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["agents"]:
        return  # Already seeded
    
    now = _now()
    
    # Create agents
    agents_data = [
        AgentCreate(
            name="Orchestrator Alpha",
            description="Primary orchestration agent for managing workflow execution",
            agent_type="orchestrator",
            autonomy_level="autonomous",
            capabilities=["task_routing", "load_balancing", "error_recovery"],
            configuration={"priority_mode": "smart"},
            max_concurrent_tasks=20,
        ),
        AgentCreate(
            name="Data Ingestor Beta",
            description="High-throughput data ingestion agent for multiple sources",
            agent_type="data_ingestion",
            autonomy_level="semi_autonomous",
            capabilities=["csv_parsing", "json_streaming", "api_polling"],
            configuration={"batch_size": 1000},
            max_concurrent_tasks=10,
        ),
        AgentCreate(
            name="Statistical Analyzer Gamma",
            description="Advanced statistical analysis agent with ML capabilities",
            agent_type="statistical_analysis",
            autonomy_level="supervised",
            capabilities=["regression", "correlation", "hypothesis_testing"],
            configuration={"confidence_level": 0.95},
            max_concurrent_tasks=5,
        ),
        AgentCreate(
            name="ML Predictor Delta",
            description="Machine learning prediction agent for forecasting",
            agent_type="ml_predictive",
            autonomy_level="semi_autonomous",
            capabilities=["time_series", "classification", "clustering"],
            configuration={"model_selection": "auto"},
            max_concurrent_tasks=3,
        ),
        AgentCreate(
            name="Insights Generator Epsilon",
            description="Natural language insight generation from analysis results",
            agent_type="insights_generation",
            autonomy_level="autonomous",
            capabilities=["nlg", "summarization", "recommendation"],
            configuration={"language": "en"},
            max_concurrent_tasks=8,
        ),
    ]
    
    agent_ids = []
    for agent_data in agents_data:
        agent = create_agent(store, agent_data)
        agent["status"] = random.choice(["active", "idle", "active"])
        agent["tasks_completed"] = random.randint(50, 500)
        agent["tasks_failed"] = random.randint(0, 20)
        agent["avg_response_time_ms"] = random.uniform(50, 300)
        agent["last_active_at"] = now - timedelta(minutes=random.randint(1, 120))
        agent_ids.append(agent["id"])
    
    # Create data sources
    data_sources_data = [
        DataSourceCreate(
            name="Sales Database",
            description="Production sales transaction database",
            source_type="postgresql",
            connection_config={"host": "db.example.com", "port": 5432, "database": "sales"},
            schema_config={"tables": ["transactions", "customers", "products"]},
            sync_frequency="hourly",
            tags=["production", "sales", "critical"],
        ),
        DataSourceCreate(
            name="Marketing API",
            description="Marketing campaign performance API",
            source_type="api",
            connection_config={"endpoint": "https://api.marketing.example.com/v2", "auth": "bearer"},
            schema_config={"endpoints": ["/campaigns", "/metrics", "/audiences"]},
            sync_frequency="daily",
            tags=["marketing", "api"],
        ),
        DataSourceCreate(
            name="Customer Feedback CSV",
            description="Weekly customer feedback export",
            source_type="csv",
            connection_config={"path": "/data/feedback/", "pattern": "feedback_*.csv"},
            schema_config={"columns": ["id", "rating", "comment", "date"]},
            sync_frequency="weekly",
            tags=["feedback", "customers"],
        ),
        DataSourceCreate(
            name="IoT Sensor Stream",
            description="Real-time IoT sensor data stream",
            source_type="kafka",
            connection_config={"brokers": ["kafka1:9092", "kafka2:9092"], "topic": "sensors"},
            schema_config={"format": "avro"},
            sync_frequency="manual",
            tags=["iot", "streaming", "real-time"],
        ),
    ]
    
    data_source_ids = []
    for ds_data in data_sources_data:
        ds = create_data_source(store, ds_data)
        ds["status"] = random.choice(["connected", "connected", "disconnected"])
        ds["record_count"] = random.randint(10000, 1000000)
        ds["last_sync_at"] = now - timedelta(hours=random.randint(1, 48))
        data_source_ids.append(ds["id"])
    
    # Create pipelines
    pipelines_data = [
        PipelineCreate(
            name="Daily Sales Analysis",
            description="Automated daily sales data analysis pipeline",
            trigger_type="scheduled",
            schedule="0 6 * * *",
            steps=[
                PipelineStep(name="Ingest Data", agent_type="data_ingestion", configuration={"source": "sales_db"}),
                PipelineStep(name="Statistical Analysis", agent_type="statistical_analysis", depends_on=["Ingest Data"]),
                PipelineStep(name="Generate Insights", agent_type="insights_generation", depends_on=["Statistical Analysis"]),
            ],
            timeout_seconds=7200,
        ),
        PipelineCreate(
            name="Customer Churn Prediction",
            description="ML-powered customer churn prediction pipeline",
            trigger_type="manual",
            steps=[
                PipelineStep(name="Load Customer Data", agent_type="data_ingestion"),
                PipelineStep(name="Feature Engineering", agent_type="statistical_analysis", depends_on=["Load Customer Data"]),
                PipelineStep(name="Predict Churn", agent_type="ml_predictive", depends_on=["Feature Engineering"]),
                PipelineStep(name="Generate Report", agent_type="insights_generation", depends_on=["Predict Churn"]),
            ],
            timeout_seconds=3600,
        ),
        PipelineCreate(
            name="Real-time Anomaly Detection",
            description="Stream processing for anomaly detection",
            trigger_type="event_driven",
            steps=[
                PipelineStep(name="Stream Ingestion", agent_type="data_ingestion"),
                PipelineStep(name="Anomaly Detection", agent_type="ml_predictive", depends_on=["Stream Ingestion"]),
                PipelineStep(name="Alert Generation", agent_type="insights_generation", depends_on=["Anomaly Detection"]),
            ],
            timeout_seconds=600,
        ),
    ]
    
    pipeline_ids = []
    for p_data in pipelines_data:
        pipeline = create_pipeline(store, p_data)
        pipeline["status"] = "active"
        pipeline["run_count"] = random.randint(10, 100)
        pipeline["success_count"] = pipeline["run_count"] - random.randint(0, 5)
        pipeline["failure_count"] = pipeline["run_count"] - pipeline["success_count"]
        pipeline["last_run_at"] = now - timedelta(hours=random.randint(1, 24))
        pipeline_ids.append(pipeline["id"])
    
    # Create analyses
    analyses_data = [
        AnalysisCreate(
            name="Q4 Revenue Analysis",
            description="Comprehensive revenue analysis for Q4 2024",
            analysis_type="descriptive",
            data_source_id=data_source_ids[0],
            configuration={"metrics": ["revenue", "growth_rate", "market_share"]},
            auto_generate_insights=True,
        ),
        AnalysisCreate(
            name="Customer Segmentation Study",
            description="Clustering analysis for customer segmentation",
            analysis_type="exploratory",
            data_source_id=data_source_ids[0],
            configuration={"algorithm": "kmeans", "n_clusters": 5},
            auto_generate_insights=True,
        ),
        AnalysisCreate(
            name="Sales Forecast 2025",
            description="Predictive analysis for 2025 sales forecast",
            analysis_type="predictive",
            data_source_id=data_source_ids[0],
            configuration={"horizon": "12_months", "model": "prophet"},
            auto_generate_insights=True,
        ),
    ]
    
    for a_data in analyses_data:
        analysis = create_analysis(store, a_data)
        if not isinstance(analysis, dict) or not analysis.get("error"):
            analysis["status"] = "completed"
            analysis["started_at"] = now - timedelta(hours=random.randint(2, 48))
            analysis["completed_at"] = analysis["started_at"] + timedelta(minutes=random.randint(5, 30))
            analysis["duration_ms"] = random.randint(5000, 30000)
            analysis["results"] = {"summary": "Analysis completed", "key_findings": ["Finding 1", "Finding 2"]}
            analysis["summary"] = "Analysis completed successfully with actionable insights."
            _generate_insights(store, analysis["id"])
    
    # Create workflows
    workflows_data = [
        WorkflowCreate(
            name="Full Data Pipeline",
            description="Complete end-to-end data processing workflow",
            workflow_type="sequential",
            nodes=[
                {"id": "start", "type": "agent", "config": {"agent_type": "data_ingestion"}},
                {"id": "process", "type": "agent", "config": {"agent_type": "statistical_analysis"}},
                {"id": "predict", "type": "agent", "config": {"agent_type": "ml_predictive"}},
                {"id": "report", "type": "output", "config": {"format": "pdf"}},
            ],
            edges=[
                {"source": "start", "target": "process"},
                {"source": "process", "target": "predict"},
                {"source": "predict", "target": "report"},
            ],
        ),
        WorkflowCreate(
            name="Conditional Analysis",
            description="Workflow with conditional branching based on data quality",
            workflow_type="conditional",
            nodes=[
                {"id": "ingest", "type": "agent", "config": {"agent_type": "data_ingestion"}},
                {"id": "quality_check", "type": "condition", "config": {"threshold": 0.95}},
                {"id": "analyze", "type": "agent", "config": {"agent_type": "statistical_analysis"}},
                {"id": "alert", "type": "output", "config": {"type": "notification"}},
            ],
            edges=[
                {"source": "ingest", "target": "quality_check"},
                {"source": "quality_check", "target": "analyze", "condition": "quality >= 0.95"},
                {"source": "quality_check", "target": "alert", "condition": "quality < 0.95"},
            ],
        ),
    ]
    
    for w_data in workflows_data:
        workflow = create_workflow(store, w_data)
        workflow["status"] = "active"
        workflow["run_count"] = random.randint(5, 50)
        workflow["last_run_at"] = now - timedelta(hours=random.randint(1, 72))
    
    # Create ML models
    models_data = [
        ModelCreate(
            name="Customer Churn Predictor",
            description="XGBoost model for customer churn prediction",
            model_type="classification",
            algorithm="xgboost",
            hyperparameters={"max_depth": 6, "learning_rate": 0.1, "n_estimators": 100},
            feature_columns=["tenure", "monthly_charges", "total_charges", "contract_type"],
            target_column="churn",
        ),
        ModelCreate(
            name="Revenue Forecaster",
            description="Prophet-based time series forecasting model",
            model_type="time_series",
            algorithm="prophet",
            hyperparameters={"seasonality_mode": "multiplicative", "yearly_seasonality": True},
            feature_columns=["date", "revenue"],
            target_column="revenue",
        ),
        ModelCreate(
            name="Anomaly Detector",
            description="Isolation Forest for anomaly detection",
            model_type="anomaly_detection",
            algorithm="isolation_forest",
            hyperparameters={"contamination": 0.1, "n_estimators": 100},
            feature_columns=["value", "timestamp"],
            target_column=None,
        ),
    ]
    
    for m_data in models_data:
        model = create_model(store, m_data)
        model["status"] = random.choice(["ready", "deployed"])
        model["accuracy"] = round(random.uniform(0.85, 0.98), 4)
        model["training_duration_ms"] = random.randint(10000, 300000)
        model["last_trained_at"] = now - timedelta(days=random.randint(1, 30))
        model["last_used_at"] = now - timedelta(hours=random.randint(1, 168))
        model["metrics"] = {
            "accuracy": model["accuracy"],
            "precision": round(random.uniform(0.8, 0.95), 4),
            "recall": round(random.uniform(0.8, 0.95), 4),
            "f1_score": round(random.uniform(0.8, 0.95), 4),
            "mse": None,
            "mae": None,
        }
    
    # Create events
    event_types = ["agent_started", "task_completed", "pipeline_executed", "insight_generated"]
    severities = ["info", "info", "info", "warning"]
    
    for i in range(20):
        event_id = str(uuid.uuid4())
        event_type = random.choice(event_types)
        store["events"][event_id] = {
            "id": event_id,
            "event_type": event_type,
            "source_type": random.choice(["agent", "pipeline", "workflow", "system"]),
            "source_id": random.choice(agent_ids + pipeline_ids) if random.random() > 0.3 else None,
            "source_name": f"Source {i+1}",
            "severity": random.choice(severities),
            "message": f"Event {event_type} occurred successfully",
            "details": {"event_number": i + 1},
            "timestamp": now - timedelta(hours=random.randint(0, 48)),
        }
    
    # Initialize settings
    store["settings"] = {
        "general": {
            "system_name": "Agent Analytics Platform",
            "timezone": "UTC",
            "date_format": "YYYY-MM-DD",
            "default_page_size": 20,
        },
        "agents": {
            "default_autonomy_level": "supervised",
            "max_concurrent_tasks_per_agent": 5,
            "task_timeout_seconds": 300,
            "retry_policy": {
                "max_retries": 3,
                "retry_delay_seconds": 10,
            },
        },
        "notifications": {
            "email_enabled": False,
            "slack_enabled": False,
            "webhook_url": None,
            "alert_thresholds": {
                "error_rate_percent": 5.0,
                "latency_ms": 1000,
            },
        },
        "data_retention": {
            "execution_logs_days": 30,
            "events_days": 90,
            "insights_days": 365,
        },
    }