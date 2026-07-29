import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import (
    IncidentRequest, SystemRequest, RemediationRequest,
    AlertSummary, CorrelationEvent, MetricPoint
)

# Collection names
INCIDENTS_COLLECTION = "incidents"
SYSTEMS_COLLECTION = "systems"
REMEDIATIONS_COLLECTION = "remediations"
ALERTS_COLLECTION = "alerts"
CORRELATION_EVENTS_COLLECTION = "correlation_events"

# Incident management functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:04d}"

def create_incident(store: dict[str, Any], data: IncidentRequest) -> Optional[dict]:
    # Verify system exists
    system = store[SYSTEMS_COLLECTION].get(data.system_id)
    if not system:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "system_id": data.system_id,
        "system_name": system["name"],
        "affected_components": data.affected_components or [],
        "business_impact": data.business_impact,
        "root_cause": None,
        "resolution": None,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incidents(store: dict[str, Any], status: Optional[List[str]] = None,
                 severity: Optional[List[str]] = None, system: Optional[str] = None,
                 search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    # Add system names to incidents
    for item in items:
        system_record = store[SYSTEMS_COLLECTION].get(item["system_id"])
        item["system_name"] = system_record["name"] if system_record else "Unknown"
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") in status]
    
    if severity:
        items = [i for i in items if i.get("severity") in severity]
    
    if system:
        items = [i for i in items if system.lower() in i.get("system_name", "").lower()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() 
                or search_lower in str(i.get("description", "")).lower()]
    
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

def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if not incident:
        return None
    
    # Add system name
    system = store[SYSTEMS_COLLECTION].get(incident["system_id"])
    incident["system_name"] = system["name"] if system else "Unknown"
    
    return incident

def update_incident(store: dict[str, Any], incident_id: str, data: IncidentRequest) -> Optional[dict]:
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if not incident:
        return None
    
    # Verify system exists if system_id changed
    if data.system_id != incident["system_id"]:
        system = store[SYSTEMS_COLLECTION].get(data.system_id)
        if not system:
            return None
        incident["system_name"] = system["name"]
    
    # Update fields
    incident.update({
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "system_id": data.system_id,
        "affected_components": data.affected_components or [],
        "business_impact": data.business_impact,
        "updated_at": datetime.utcnow()
    })
    
    return incident

def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    
    # Delete related remediations
    remediations_to_delete = [r_id for r_id, r in store[REMEDIATIONS_COLLECTION].items() 
                             if r["incident_id"] == incident_id]
    for r_id in remediations_to_delete:
        del store[REMEDIATIONS_COLLECTION][r_id]
    
    del store[INCIDENTS_COLLECTION][incident_id]
    return True

def execute_remediation(store: dict[str, Any], incident_id: str, data: RemediationRequest) -> Optional[dict]:
    # Verify incident exists
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if not incident:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_id": incident_id,
        "action_type": data.action_type,
        "action_name": data.action_name,
        "status": "pending",
        "parameters": data.parameters or {},
        "result": None,
        "error_message": None,
        "executed_at": now,
        "completed_at": None
    }
    store[REMEDIATIONS_COLLECTION][record_id] = record
    
    # Simulate execution
    if not data.requires_approval:
        record["status"] = "completed"
        record["completed_at"] = now + timedelta(seconds=30)
        record["result"] = f"Successfully executed {data.action_name}"
    
    return record

# System management functions
def create_system(store: dict[str, Any], data: SystemRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "system_type": data.system_type,
        "environment": data.environment,
        "endpoint": data.endpoint,
        "description": data.description,
        "status": "healthy",
        "last_check": now,
        "created_at": now,
        "updated_at": now
    }
    store[SYSTEMS_COLLECTION][record_id] = record
    return record

def get_systems(store: dict[str, Any], environment: Optional[str] = None,
               status: Optional[str] = None, search: Optional[str] = None) -> dict:
    items = list(store[SYSTEMS_COLLECTION].values())
    
    # Apply filters
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() 
                or search_lower in str(i.get("description", "")).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name") or "")
    
    return {"items": items}

def get_system(store: dict[str, Any], system_id: str) -> Optional[dict]:
    return store[SYSTEMS_COLLECTION].get(system_id)

def update_system(store: dict[str, Any], system_id: str, data: SystemRequest) -> Optional[dict]:
    system = store[SYSTEMS_COLLECTION].get(system_id)
    if not system:
        return None
    
    system.update({
        "name": data.name,
        "system_type": data.system_type,
        "environment": data.environment,
        "endpoint": data.endpoint,
        "description": data.description,
        "updated_at": datetime.utcnow(),
        "last_check": datetime.utcnow()
    })
    
    return system

def delete_system(store: dict[str, Any], system_id: str) -> bool:
    if system_id not in store[SYSTEMS_COLLECTION]:
        return False
    
    # Check for active incidents
    active_incidents = [i for i in store[INCIDENTS_COLLECTION].values() 
                       if i["system_id"] == system_id and i["status"] != "resolved"]
    if active_incidents:
        return False
    
    del store[SYSTEMS_COLLECTION][system_id]
    return True

def get_system_metrics(store: dict[str, Any], system_id: str, time_range: str) -> Optional[dict]:
    system = store[SYSTEMS_COLLECTION].get(system_id)
    if not system:
        return None
    
    # Generate mock time-series data
    now = datetime.utcnow()
    hours = {"1h": 1, "6h": 6, "24h": 24}[time_range]
    points = []
    
    for i in range(hours * 6):  # 6 points per hour (10-minute intervals)
        timestamp = now - timedelta(minutes=10 * i)
        points.append({
            "timestamp": timestamp,
            "value": round(random.uniform(20, 80), 2)
        })
    
    points.reverse()  # Oldest first
    
    return {
        "cpu_usage": points,
        "memory_usage": [{"timestamp": p["timestamp"], "value": round(random.uniform(40, 90), 2)} for p in points],
        "response_times": [{"timestamp": p["timestamp"], "value": round(random.uniform(100, 500), 2)} for p in points],
        "error_rates": [{"timestamp": p["timestamp"], "value": round(random.uniform(0, 5), 2)} for p in points]
    }

# Dashboard functions
def get_executive_dashboard(store: dict[str, Any]) -> dict:
    systems = list(store[SYSTEMS_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())
    
    total_systems = len(systems)
    healthy_systems = len([s for s in systems if s["status"] == "healthy"])
    
    active_incidents = [i for i in incidents if i["status"] != "resolved"]
    p1_count = len([i for i in active_incidents if i["severity"] == "P1"])
    p2_count = len([i for i in active_incidents if i["severity"] == "P2"])
    p3_count = len([i for i in active_incidents if i["severity"] == "P3"])
    
    return {
        "system_health": {
            "healthy_systems": healthy_systems,
            "total_systems": total_systems,
            "availability_pct": round(healthy_systems / max(total_systems, 1) * 100, 2)
        },
        "active_incidents": {
            "p1_count": p1_count,
            "p2_count": p2_count,
            "p3_count": p3_count,
            "total_count": len(active_incidents)
        },
        "performance_metrics": {
            "avg_response_time_ms": round(random.uniform(200, 800), 2),
            "rfc_calls_per_second": round(random.uniform(50, 200), 2),
            "active_users": random.randint(100, 500),
            "batch_jobs_running": random.randint(5, 25)
        },
        "sla_status": {
            "current_month_pct": round(random.uniform(95, 99.9), 2),
            "target_pct": 99.5
        }
    }

def get_operations_dashboard(store: dict[str, Any], time_range: str) -> dict:
    now = datetime.utcnow()
    
    # Generate recent alerts
    recent_alerts = []
    systems = list(store[SYSTEMS_COLLECTION].values())
    
    for i in range(5):
        if systems:
            system = random.choice(systems)
            alert = {
                "id": str(uuid.uuid4()),
                "message": f"High CPU usage detected on {system['name']}",
                "severity": random.choice(["info", "warning", "critical"]),
                "system_name": system["name"],
                "timestamp": now - timedelta(minutes=random.randint(1, 60))
            }
            recent_alerts.append(alert)
    
    # Generate correlation events
    correlation_events = []
    for i in range(3):
        event = {
            "id": str(uuid.uuid4()),
            "event_type": random.choice(["Performance Degradation", "Network Latency", "Database Lock"]),
            "affected_systems": [s["name"] for s in random.sample(systems, min(2, len(systems)))],
            "confidence_score": round(random.uniform(0.6, 0.95), 2),
            "timestamp": now - timedelta(minutes=random.randint(5, 120))
        }
        correlation_events.append(event)
    
    return {
        "real_time_metrics": {
            "cpu_usage_pct": round(random.uniform(30, 80), 2),
            "memory_usage_pct": round(random.uniform(40, 85), 2),
            "db_locks_count": random.randint(0, 10),
            "queue_depth": random.randint(0, 50)
        },
        "recent_alerts": recent_alerts,
        "correlation_events": correlation_events
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed systems
    if not store[SYSTEMS_COLLECTION]:
        systems_data = [
            {
                "name": "SAP S/4HANA Production",
                "system_type": "S4HANA",
                "environment": "production",
                "endpoint": "https://s4hana-prod.company.com:8443",
                "description": "Main ERP production system"
            },
            {
                "name": "SAP BTP Integration Suite",
                "system_type": "BTP",
                "environment": "production",
                "endpoint": "https://integration.btp.company.com",
                "description": "Cloud integration platform"
            },
            {
                "name": "SuccessFactors HCM",
                "system_type": "SuccessFactors",
                "environment": "production",
                "endpoint": "https://company.successfactors.com",
                "description": "Human capital management system"
            },
            {
                "name": "SAP Analytics Cloud",
                "system_type": "SAC",
                "environment": "production",
                "endpoint": "https://company.sapanalytics.cloud",
                "description": "Business intelligence and analytics"
            },
            {
                "name": "S/4HANA Staging",
                "system_type": "S4HANA",
                "environment": "staging",
                "endpoint": "https://s4hana-stage.company.com:8443",
                "description": "Staging environment for testing"
            }
        ]
        
        for system_data in systems_data:
            from src.schemas import SystemRequest
            system_req = SystemRequest(**system_data)
            create_system(store, system_req)
    
    # Seed incidents
    if not store[INCIDENTS_COLLECTION]:
        systems = list(store[SYSTEMS_COLLECTION].values())
        if systems:
            incidents_data = [
                {
                    "title": "High CPU usage in production S/4HANA",
                    "description": "CPU utilization consistently above 85% for the past 30 minutes",
                    "severity": "P1",
                    "system_id": systems[0]["id"],
                    "affected_components": ["Application Server", "Database"],
                    "business_impact": "Slow response times affecting user transactions"
                },
                {
                    "title": "Integration failure with SuccessFactors",
                    "description": "Employee data sync failing between S/4HANA and SuccessFactors",
                    "severity": "P2",
                    "system_id": systems[2]["id"],
                    "affected_components": ["Data Replication"],
                    "business_impact": "Employee master data not updated in real-time"
                },
                {
                    "title": "SAC dashboard loading slowly",
                    "description": "Analytics dashboards taking over 30 seconds to load",
                    "severity": "P3",
                    "system_id": systems[3]["id"],
                    "affected_components": ["Query Engine"],
                    "business_impact": "Delayed reporting and decision making"
                }
            ]
            
            for incident_data in incidents_data:
                from src.schemas import IncidentRequest
                incident_req = IncidentRequest(**incident_data)
                create_incident(store, incident_req)