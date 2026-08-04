import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import DashboardCreate, DashboardUpdate, IncidentCreate, IncidentUpdate, AgentCreate, AgentUpdate

DASHBOARDS_COLLECTION = "dashboards"
INCIDENTS_COLLECTION = "incidents"
AGENTS_COLLECTION = "agents"

# Dashboard functions
def create_dashboard(store: dict[str, Any], data: DashboardCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_updated_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DASHBOARDS_COLLECTION][record_id] = record
    return record

def get_dashboard(store: dict[str, Any], dashboard_id: str) -> Optional[dict]:
    return store[DASHBOARDS_COLLECTION].get(dashboard_id)

def get_dashboards(store: dict[str, Any], type: Optional[str] = None, region: Optional[str] = None, 
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DASHBOARDS_COLLECTION].values())
    
    # Filter by type
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Filter by region
    if region:
        items = [i for i in items if i.get("region") == region]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_dashboard(store: dict[str, Any], dashboard_id: str, data: DashboardUpdate) -> Optional[dict]:
    record = store[DASHBOARDS_COLLECTION].get(dashboard_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_dashboard(store: dict[str, Any], dashboard_id: str) -> bool:
    if dashboard_id not in store[DASHBOARDS_COLLECTION]:
        return False
    del store[DASHBOARDS_COLLECTION][dashboard_id]
    return True

# Incident functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:06d}"

def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    return store[INCIDENTS_COLLECTION].get(incident_id)

def get_incidents(store: dict[str, Any], severity: Optional[str] = None, status: Optional[str] = None,
                 system: Optional[str] = None, assignee: Optional[str] = None, 
                 created_after: Optional[datetime] = None, sort_by: str = "created_at", 
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    # Apply filters
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if system:
        items = [i for i in items if i.get("system") == system]
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    if created_after:
        items = [i for i in items if i.get("created_at") and i.get("created_at") >= created_after]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "low"), 3), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if status is being changed to resolved
    if "status" in update_data and update_data["status"] == "resolved" and record.get("status") != "resolved":
        record["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True

# Agent functions
def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "inactive",
        "last_execution": None,
        "execution_count": 0,
        "success_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    store[AGENTS_COLLECTION][record_id] = record
    return record

def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    return store[AGENTS_COLLECTION].get(agent_id)

def get_agents(store: dict[str, Any], type: Optional[str] = None, status: Optional[str] = None,
              region: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[AGENTS_COLLECTION].values())
    
    # Apply filters
    if type:
        items = [i for i in items if i.get("type") == type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if region:
        items = [i for i in items if i.get("region") == region]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    record = store[AGENTS_COLLECTION].get(agent_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store[AGENTS_COLLECTION]:
        return False
    del store[AGENTS_COLLECTION][agent_id]
    return True

def start_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    record = store[AGENTS_COLLECTION].get(agent_id)
    if not record:
        return None
    
    record["status"] = "active"
    record["last_execution"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record

def stop_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    record = store[AGENTS_COLLECTION].get(agent_id)
    if not record:
        return None
    
    record["status"] = "inactive" 
    record["updated_at"] = datetime.utcnow()
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed dashboards
    if not store[DASHBOARDS_COLLECTION]:
        dashboard_data = [
            DashboardCreate(
                name="Supply Chain Performance Dashboard",
                description="Real-time monitoring of supply chain KPIs and logistics operations",
                type="supply_chain",
                region="Europe",
                config={"refresh_interval": 300, "alert_threshold": 85}
            ),
            DashboardCreate(
                name="Production Line Efficiency",
                description="Manufacturing line performance and OEE tracking",
                type="production",
                region="North America",
                config={"refresh_interval": 120, "oee_target": 85}
            ),
            DashboardCreate(
                name="Financial Operations Control",
                description="Financial metrics and budget tracking dashboard",
                type="financial",
                region="Asia Pacific",
                config={"currency": "USD", "reporting_period": "monthly"}
            ),
            DashboardCreate(
                name="SAP System Health Monitor",
                description="System performance and availability monitoring",
                type="system_health",
                region="Global",
                config={"health_check_interval": 60, "alert_on_downtime": True}
            ),
            DashboardCreate(
                name="Regulatory Compliance Tracker",
                description="Compliance status and audit trail monitoring",
                type="compliance",
                region="Europe",
                config={"audit_retention_days": 2555, "compliance_frameworks": ["GDPR", "SOX"]}
            )
        ]
        
        for data in dashboard_data:
            create_dashboard(store, data)
    
    # Seed incidents
    if not store[INCIDENTS_COLLECTION]:
        base_date = datetime.utcnow()
        incident_data = [
            IncidentCreate(
                title="Supply Chain Disruption - Raw Material Shortage",
                description="Critical shortage of palm oil affecting production lines in Malaysia facility",
                severity="critical",
                system="SAP S/4HANA Supply Chain",
                assignee="sarah.johnson@unilever.com",
                reporter="logistics.team@unilever.com"
            ),
            IncidentCreate(
                title="Production Line Downtime - Equipment Failure",
                description="Packaging machine failure causing production delays",
                severity="high",
                system="SAP Manufacturing Execution",
                assignee="mike.chen@unilever.com",
                reporter="production.floor@unilever.com"
            ),
            IncidentCreate(
                title="Financial Reporting Discrepancy",
                description="Month-end closing shows variance in cost allocation",
                severity="medium",
                system="SAP Financial Accounting",
                assignee="anna.smith@unilever.com",
                reporter="finance.controller@unilever.com"
            ),
            IncidentCreate(
                title="System Performance Degradation",
                description="SAP system response times exceeding SLA thresholds",
                severity="medium",
                system="SAP Basis Infrastructure",
                assignee="tech.support@unilever.com",
                reporter="system.monitoring@unilever.com"
            ),
            IncidentCreate(
                title="Data Privacy Audit Finding",
                description="Personal data retention policy violation detected",
                severity="low",
                system="SAP Data Management",
                assignee="compliance.team@unilever.com",
                reporter="audit.department@unilever.com"
            )
        ]
        
        for data in incident_data:
            create_incident(store, data)
    
    # Seed agents
    if not store[AGENTS_COLLECTION]:
        agent_data = [
            AgentCreate(
                name="Supply Chain Intelligence Agent",
                description="Monitors supply chain disruptions and predicts potential bottlenecks",
                type="supply_chain",
                region="Global",
                configuration={
                    "monitoring_interval": 300,
                    "prediction_horizon_days": 14,
                    "alert_threshold": 0.8,
                    "data_sources": ["suppliers", "logistics", "demand_planning"]
                }
            ),
            AgentCreate(
                name="Production Optimization Agent", 
                description="Optimizes production schedules and identifies efficiency opportunities",
                type="production",
                region="Europe",
                configuration={
                    "optimization_frequency": "hourly",
                    "efficiency_targets": {"oee": 85, "yield": 92},
                    "integration_points": ["mes", "quality_systems", "maintenance"]
                }
            ),
            AgentCreate(
                name="Financial Anomaly Detection Agent",
                description="Detects unusual financial patterns and potential fraud indicators",
                type="financial", 
                region="North America",
                configuration={
                    "detection_algorithms": ["isolation_forest", "statistical_outliers"],
                    "monitoring_accounts": ["cash", "receivables", "payables"],
                    "alert_sensitivity": "high"
                }
            ),
            AgentCreate(
                name="System Health Monitoring Agent",
                description="Monitors SAP system performance and predicts maintenance needs",
                type="system_health",
                region="Asia Pacific",
                configuration={
                    "health_metrics": ["cpu", "memory", "disk", "response_time"],
                    "predictive_models": ["resource_utilization", "failure_prediction"],
                    "escalation_rules": {"critical": "immediate", "warning": "15min"}
                }
            ),
            AgentCreate(
                name="Compliance Monitoring Agent",
                description="Ensures regulatory compliance and tracks audit requirements",
                type="compliance",
                region="Global", 
                configuration={
                    "regulations": ["GDPR", "SOX", "FDA", "ISO27001"],
                    "audit_frequency": "continuous",
                    "risk_assessment": "quarterly",
                    "remediation_tracking": True
                }
            )
        ]
        
        for data in agent_data:
            create_agent(store, data)