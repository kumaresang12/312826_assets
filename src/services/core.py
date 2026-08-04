import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from src.schemas import (
    IncidentRequest, AnomalyResponse, RecommendationResponse, AgentDecisionResponse,
    ExecutiveDashboardResponse, OperationsDashboardResponse, IncidentTrend, SystemHealth
)
from src.database import get_store

_INCIDENTS_COLLECTION = "incidents"
_ANOMALIES_COLLECTION = "anomalies"
_RECOMMENDATIONS_COLLECTION = "recommendations"
_AGENT_DECISIONS_COLLECTION = "agent_decisions"

# Counter for incident numbers
_incident_counter = 0

def _next_incident_number(store: dict[str, Any]) -> str:
    global _incident_counter
    _incident_counter = max(_incident_counter, len(store[_INCIDENTS_COLLECTION]))
    _incident_counter += 1
    return f"INC-{_incident_counter:04d}"

# Incident operations
def create_incident(store: dict[str, Any], data: IncidentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        "status": "open",
        **data.model_dump(),
        "root_cause": None,
        "confidence_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    return store[_INCIDENTS_COLLECTION].get(incident_id)

def get_incidents(store: dict[str, Any], status: str = None, priority: str = None,
                  category: str = None, system_id: str = None, assigned_to: str = None,
                  search: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_INCIDENTS_COLLECTION].values())

    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if category:
        items = [i for i in items if i.get("category") == category]
    if system_id:
        items = [i for i in items if i.get("system_id") == system_id]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (search_lower in str(i.get("title", "")).lower() or
                                    search_lower in str(i.get("description", "")).lower())]

    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        # Custom priority sorting: p1 > p2 > p3 > p4
        priority_order = {"p1": 1, "p2": 2, "p3": 3, "p4": 4}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "p4"), 4), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_incident(store: dict[str, Any], incident_id: str, data: IncidentRequest) -> Optional[dict]:
    record = store[_INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    # Update fields from request
    update_data = data.model_dump()
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

# Anomaly operations
def get_anomalies(store: dict[str, Any], system_id: str = None, metric_name: str = None,
                  severity: str = None, status: str = None, from_date: datetime = None,
                  to_date: datetime = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ANOMALIES_COLLECTION].values())

    # Apply filters
    if system_id:
        items = [i for i in items if i.get("system_id") == system_id]
    if metric_name:
        items = [i for i in items if i.get("metric_name") == metric_name]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if from_date:
        items = [i for i in items if i.get("detected_at") and i["detected_at"] >= from_date]
    if to_date:
        items = [i for i in items if i.get("detected_at") and i["detected_at"] <= to_date]

    # Sort by detected_at desc
    items.sort(key=lambda i: i.get("detected_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def acknowledge_anomaly(store: dict[str, Any], anomaly_id: str) -> Optional[dict]:
    record = store[_ANOMALIES_COLLECTION].get(anomaly_id)
    if not record:
        return None
    
    record["status"] = "acknowledged"
    record["acknowledged_at"] = datetime.utcnow()
    return record

# Recommendation operations
def get_recommendations(store: dict[str, Any], incident_id: str = None, status: str = None,
                       risk_level: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_RECOMMENDATIONS_COLLECTION].values())

    # Apply filters
    if incident_id:
        items = [i for i in items if i.get("incident_id") == incident_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def approve_recommendation(store: dict[str, Any], recommendation_id: str, comment: str) -> Optional[dict]:
    record = store[_RECOMMENDATIONS_COLLECTION].get(recommendation_id)
    if not record or record.get("status") != "pending":
        return None
    
    record["status"] = "approved"
    record["approval_comment"] = comment
    record["approved_at"] = datetime.utcnow()
    return record

def reject_recommendation(store: dict[str, Any], recommendation_id: str, reason: str) -> Optional[dict]:
    record = store[_RECOMMENDATIONS_COLLECTION].get(recommendation_id)
    if not record or record.get("status") != "pending":
        return None
    
    record["status"] = "rejected"
    record["rejection_reason"] = reason
    return record

# Agent Decision operations
def get_agent_decisions(store: dict[str, Any], agent_type: str = None, incident_id: str = None,
                       from_date: datetime = None, to_date: datetime = None,
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AGENT_DECISIONS_COLLECTION].values())

    # Apply filters
    if agent_type:
        items = [i for i in items if i.get("agent_type") == agent_type]
    if incident_id:
        items = [i for i in items if i.get("incident_id") == incident_id]
    if from_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
    if to_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

# Dashboard operations
def get_executive_dashboard(store: dict[str, Any], time_range: str) -> dict:
    incidents = list(store[_INCIDENTS_COLLECTION].values())
    
    # Filter by time range
    today = datetime.utcnow().date()
    if time_range == "7d":
        cutoff = today - timedelta(days=7)
    elif time_range == "90d":
        cutoff = today - timedelta(days=90)
    else:  # 30d default
        cutoff = today - timedelta(days=30)
    
    cutoff_dt = datetime.combine(cutoff, datetime.min.time())
    filtered_incidents = [i for i in incidents if i.get("created_at") and i["created_at"] >= cutoff_dt]
    
    total_incidents = len(filtered_incidents)
    
    # Calculate MTTR for resolved incidents
    resolved_incidents = [i for i in filtered_incidents if i.get("status") in ["resolved", "closed"]]
    if resolved_incidents:
        total_resolution_time = sum(
            (i["updated_at"] - i["created_at"]).total_seconds() / 3600
            for i in resolved_incidents
            if i.get("created_at") and i.get("updated_at")
        )
        mttr_hours = total_resolution_time / len(resolved_incidents) if resolved_incidents else 0
    else:
        mttr_hours = 0.0
    
    # FCR percentage (assume first contact resolution if resolved without status change)
    fcr_count = len([i for i in resolved_incidents if i.get("status") == "resolved"])
    fcr_percentage = (fcr_count / total_incidents * 100) if total_incidents > 0 else 0.0
    
    # SLA compliance (assume 95% compliance)
    sla_compliance = 95.0
    
    # Agent resolved percentage (assume 80% agent resolved)
    agent_resolved_percentage = 80.0
    
    # Generate incident trends
    incident_trends = []
    for i in range(30):  # Last 30 days
        trend_date = today - timedelta(days=29-i)
        trend_dt = datetime.combine(trend_date, datetime.min.time())
        next_day_dt = trend_dt + timedelta(days=1)
        
        count = len([
            inc for inc in incidents
            if inc.get("created_at") and trend_dt <= inc["created_at"] < next_day_dt
        ])
        
        incident_trends.append({
            "date": trend_date.isoformat(),
            "count": count
        })
    
    return {
        "total_incidents": total_incidents,
        "mttr_hours": round(mttr_hours, 2),
        "fcr_percentage": round(fcr_percentage, 2),
        "sla_compliance": sla_compliance,
        "agent_resolved_percentage": agent_resolved_percentage,
        "incident_trends": incident_trends
    }

def get_operations_dashboard(store: dict[str, Any]) -> dict:
    incidents = list(store[_INCIDENTS_COLLECTION].values())
    recommendations = list(store[_RECOMMENDATIONS_COLLECTION].values())
    anomalies = list(store[_ANOMALIES_COLLECTION].values())
    
    # Count active incidents
    active_incidents = len([i for i in incidents if i.get("status") in ["open", "in_progress"]])
    
    # Count pending approvals
    pending_approvals = len([r for r in recommendations if r.get("status") == "pending"])
    
    # Count recent anomalies (last 24 hours)
    yesterday = datetime.utcnow() - timedelta(days=1)
    recent_anomalies = len([
        a for a in anomalies
        if a.get("detected_at") and a["detected_at"] >= yesterday
    ])
    
    # Generate system health data
    systems = set(i.get("system_id") for i in incidents if i.get("system_id"))
    system_health = []
    
    for system_id in sorted(systems):
        system_incidents = [i for i in incidents if i.get("system_id") == system_id]
        active_system_incidents = [i for i in system_incidents if i.get("status") in ["open", "in_progress"]]
        
        if len(active_system_incidents) >= 3:
            status = "critical"
            health_score = 25.0
        elif len(active_system_incidents) >= 1:
            status = "warning" 
            health_score = 70.0
        else:
            status = "healthy"
            health_score = 95.0
            
        system_health.append({
            "system_id": system_id,
            "status": status,
            "health_score": health_score
        })
    
    return {
        "active_incidents": active_incidents,
        "pending_approvals": pending_approvals,
        "recent_anomalies": recent_anomalies,
        "system_health": system_health
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_INCIDENTS_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample incidents
    incident_data = [
        {
            "title": "High CPU utilization on SAP HANA database",
            "description": "CPU usage has exceeded 90% for the past 15 minutes on the primary HANA database server. This is impacting query performance and user response times.",
            "system_id": "HANA-PRD-001",
            "category": "performance",
            "priority": "p1",
            "tags": ["database", "performance", "cpu"]
        },
        {
            "title": "Integration failure between SAP ECC and Salesforce",
            "description": "The daily customer data synchronization job has failed for the past 3 days. Customer records are not being updated in Salesforce.",
            "system_id": "ECC-SFDC-INT",
            "category": "integration",
            "priority": "p2",
            "tags": ["integration", "salesforce", "sync"]
        },
        {
            "title": "Unauthorized access attempt detected",
            "description": "Multiple failed login attempts detected from IP address 192.168.1.100. Possible brute force attack in progress.",
            "system_id": "SAP-SECURITY",
            "category": "security",
            "priority": "p1",
            "tags": ["security", "login", "brute-force"]
        },
        {
            "title": "Data inconsistency in financial reports",
            "description": "Revenue figures in the monthly financial report do not match the source data. Investigation needed to identify root cause.",
            "system_id": "FIN-RPT-001",
            "category": "data",
            "priority": "p3",
            "tags": ["finance", "reports", "data-quality"]
        }
    ]
    
    for data in incident_data:
        from src.schemas import IncidentRequest
        create_incident(store, IncidentRequest(**data))
    
    # Create sample anomalies
    anomaly_data = [
        {
            "id": str(uuid.uuid4()),
            "system_id": "HANA-PRD-001",
            "metric_name": "cpu_utilization",
            "current_value": 92.5,
            "baseline_value": 45.0,
            "deviation": 47.5,
            "severity": "critical",
            "status": "active",
            "description": "CPU usage significantly higher than normal baseline",
            "detected_at": now - timedelta(minutes=30)
        },
        {
            "id": str(uuid.uuid4()),
            "system_id": "ECC-PRD-001",
            "metric_name": "response_time",
            "current_value": 2.8,
            "baseline_value": 1.2,
            "severity": "high",
            "status": "acknowledged",
            "description": "Response time degradation detected",
            "detected_at": now - timedelta(hours=2),
            "acknowledged_at": now - timedelta(hours=1)
        },
        {
            "id": str(uuid.uuid4()),
            "system_id": "BW-PRD-001", 
            "metric_name": "memory_usage",
            "current_value": 78.2,
            "baseline_value": 65.0,
            "deviation": 13.2,
            "severity": "medium",
            "status": "active",
            "description": "Memory usage above normal threshold",
            "detected_at": now - timedelta(minutes=45)
        }
    ]
    
    for anomaly in anomaly_data:
        store[_ANOMALIES_COLLECTION][anomaly["id"]] = anomaly
    
    # Create sample recommendations
    incidents = list(store[_INCIDENTS_COLLECTION].values())
    if incidents:
        recommendation_data = [
            {
                "id": str(uuid.uuid4()),
                "incident_id": incidents[0]["id"],
                "title": "Scale up database resources",
                "description": "Increase CPU and memory allocation for the HANA database to handle the current load. This should resolve the performance issues.",
                "risk_level": "low",
                "confidence_score": 0.89,
                "status": "pending",
                "execution_steps": [
                    "Stop application services",
                    "Scale up database instance", 
                    "Restart database services",
                    "Verify performance metrics",
                    "Resume application services"
                ],
                "created_at": now - timedelta(minutes=20)
            },
            {
                "id": str(uuid.uuid4()),
                "incident_id": incidents[1]["id"],
                "title": "Restart integration service and resync data",
                "description": "Restart the integration service and trigger a full data resynchronization to resolve the sync failures.",
                "risk_level": "medium",
                "confidence_score": 0.76,
                "status": "approved",
                "approval_comment": "Approved for execution during maintenance window",
                "execution_steps": [
                    "Stop integration service",
                    "Clear sync queue",
                    "Restart integration service",
                    "Trigger full resync",
                    "Monitor sync progress"
                ],
                "created_at": now - timedelta(hours=1),
                "approved_at": now - timedelta(minutes=30)
            }
        ]
        
        for recommendation in recommendation_data:
            store[_RECOMMENDATIONS_COLLECTION][recommendation["id"]] = recommendation
    
    # Create sample agent decisions
    agent_decision_data = [
        {
            "id": str(uuid.uuid4()),
            "agent_type": "triage",
            "decision_type": "priority_assignment",
            "incident_id": incidents[0]["id"] if incidents else None,
            "input_data": {
                "title": "High CPU utilization",
                "system_impact": "high",
                "affected_users": 150
            },
            "output_data": {
                "priority": "p1",
                "reasoning": "High impact system with many affected users"
            },
            "confidence_score": 0.92,
            "execution_time_ms": 245,
            "model_version": "triage-v2.1.0",
            "created_at": now - timedelta(minutes=35)
        },
        {
            "id": str(uuid.uuid4()),
            "agent_type": "anomaly",
            "decision_type": "severity_classification",
            "input_data": {
                "metric": "cpu_utilization",
                "current_value": 92.5,
                "baseline": 45.0,
                "deviation": 47.5
            },
            "output_data": {
                "severity": "critical",
                "reasoning": "Deviation exceeds 3 standard deviations from baseline"
            },
            "confidence_score": 0.95,
            "execution_time_ms": 89,
            "model_version": "anomaly-v1.3.2",
            "created_at": now - timedelta(minutes=31)
        },
        {
            "id": str(uuid.uuid4()),
            "agent_type": "rca",
            "decision_type": "root_cause_analysis",
            "incident_id": incidents[1]["id"] if len(incidents) > 1 else None,
            "input_data": {
                "error_logs": ["Connection timeout", "Authentication failed"],
                "system_metrics": {"cpu": 45, "memory": 67}
            },
            "output_data": {
                "root_cause": "OAuth token expired for Salesforce integration",
                "confidence": 0.84
            },
            "confidence_score": 0.84,
            "execution_time_ms": 1250,
            "model_version": "rca-v1.1.0",
            "created_at": now - timedelta(hours=2)
        }
    ]
    
    for decision in agent_decision_data:
        store[_AGENT_DECISIONS_COLLECTION][decision["id"]] = decision