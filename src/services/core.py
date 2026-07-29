import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import (
    IncidentCreate, IncidentUpdate, SapSystemCreate, SapSystemUpdate,
    RemediationExecute, RemediationActionUpdate
)
from src.database import get_store

# Collection names
INCIDENTS_COLLECTION = "incidents"
SAP_SYSTEMS_COLLECTION = "sap_systems"
REMEDIATION_ACTIONS_COLLECTION = "remediation_actions"

# Risk score mapping for remediation actions
RISK_SCORES = {
    "restart_service": 0.3,
    "clear_cache": 0.2,
    "scale_resources": 0.7,
    "failover": 0.8,
    "custom_script": 0.9
}

# Incident Management Functions
def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    # Verify source system exists
    if data.source_system_id not in store[SAP_SYSTEMS_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Source system not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-generate confidence score if root cause is provided (simulate AI analysis)
    confidence_score = None
    if hasattr(data, 'root_cause_hypothesis') and data.root_cause_hypothesis:
        confidence_score = 0.75  # Simulated AI confidence
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "open",
        "confidence_score": confidence_score,
        "root_cause_hypothesis": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
        "resolved_at": None
    }
    
    store[INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incidents(store: dict[str, Any], status: Optional[str] = None,
                 severity: Optional[str] = None, sap_domain: Optional[str] = None,
                 assigned_to: Optional[str] = None, page: int = 1, page_size: int = 20,
                 sort_by: str = "created_at", order: str = "desc") -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if sap_domain:
        items = [i for i in items if i.get("sap_domain") == sap_domain]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    return store[INCIDENTS_COLLECTION].get(incident_id)

def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Set resolved_at when status changes to resolved
    if data.status == "resolved" and record["status"] != "resolved":
        record["resolved_at"] = now
    
    record["updated_at"] = now
    return record

# SAP System Management Functions
def create_sap_system(store: dict[str, Any], data: SapSystemCreate) -> dict:
    # Check for unique system_id
    for system in store[SAP_SYSTEMS_COLLECTION].values():
        if system["system_id"] == data.system_id:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="System ID already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "last_heartbeat": None,
        "created_at": now,
        "updated_at": now
    }
    
    store[SAP_SYSTEMS_COLLECTION][record_id] = record
    return record

def get_sap_systems(store: dict[str, Any], system_type: Optional[str] = None,
                   status: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SAP_SYSTEMS_COLLECTION].values())
    
    # Apply filters
    if system_type:
        items = [i for i in items if i.get("system_type") == system_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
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

def get_sap_system(store: dict[str, Any], system_id: str) -> Optional[dict]:
    return store[SAP_SYSTEMS_COLLECTION].get(system_id)

def update_sap_system(store: dict[str, Any], system_id: str, data: SapSystemUpdate) -> Optional[dict]:
    record = store[SAP_SYSTEMS_COLLECTION].get(system_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_sap_system(store: dict[str, Any], system_id: str) -> bool:
    if system_id not in store[SAP_SYSTEMS_COLLECTION]:
        return False
    
    # Cascade delete associated incidents
    incidents_to_delete = [
        inc_id for inc_id, incident in store[INCIDENTS_COLLECTION].items()
        if incident.get("source_system_id") == system_id
    ]
    
    for inc_id in incidents_to_delete:
        del store[INCIDENTS_COLLECTION][inc_id]
    
    del store[SAP_SYSTEMS_COLLECTION][system_id]
    return True

# Remediation Action Functions
def execute_remediation(store: dict[str, Any], incident_id: str, data: RemediationExecute) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate risk score
    risk_score = RISK_SCORES.get(data.action_type, 0.5)
    
    # High-risk actions require approval
    requires_approval = data.requires_approval or risk_score > 0.5
    
    record = {
        "id": record_id,
        "incident_id": incident_id,
        **data.model_dump(),
        "status": "pending",
        "requires_approval": requires_approval,
        "approval_notes": None,
        "execution_log": None,
        "risk_score": risk_score,
        "created_at": now,
        "updated_at": now,
        "executed_at": None
    }
    
    store[REMEDIATION_ACTIONS_COLLECTION][record_id] = record
    return record

def get_remediation_actions(store: dict[str, Any], incident_id: Optional[str] = None,
                           status: Optional[str] = None, action_type: Optional[str] = None,
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store[REMEDIATION_ACTIONS_COLLECTION].values())
    
    # Apply filters
    if incident_id:
        items = [i for i in items if i.get("incident_id") == incident_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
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

def get_remediation_action(store: dict[str, Any], action_id: str) -> Optional[dict]:
    return store[REMEDIATION_ACTIONS_COLLECTION].get(action_id)

def update_remediation_action(store: dict[str, Any], action_id: str, data: RemediationActionUpdate) -> Optional[dict]:
    record = store[REMEDIATION_ACTIONS_COLLECTION].get(action_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Set executed_at when approved
    if data.status == "approved":
        record["status"] = "executing"
        record["executed_at"] = now
        record["execution_log"] = f"Remediation action {record['action_type']} initiated at {now.isoformat()}"
    
    record["updated_at"] = now
    return record

# Dashboard Metrics Function
def get_dashboard_metrics(store: dict[str, Any], time_range: str = "1h", sap_domain: Optional[str] = None) -> dict:
    incidents = list(store[INCIDENTS_COLLECTION].values())
    remediation_actions = list(store[REMEDIATION_ACTIONS_COLLECTION].values())
    sap_systems = list(store[SAP_SYSTEMS_COLLECTION].values())
    
    now = datetime.utcnow()
    
    # Time range filtering
    time_deltas = {
        "1h": timedelta(hours=1),
        "4h": timedelta(hours=4), 
        "24h": timedelta(hours=24),
        "7d": timedelta(days=7)
    }
    
    time_cutoff = now - time_deltas.get(time_range, timedelta(hours=1))
    
    # Filter incidents by time range and domain
    filtered_incidents = [
        inc for inc in incidents
        if datetime.fromisoformat(inc["created_at"].replace("Z", "+00:00")) >= time_cutoff
    ]
    
    if sap_domain:
        filtered_incidents = [inc for inc in filtered_incidents if inc.get("sap_domain") == sap_domain]
    
    total_incidents = len(filtered_incidents)
    active_incidents = len([inc for inc in filtered_incidents if inc["status"] in ["open", "in_progress"]])
    
    # Calculate MTTR for resolved incidents
    resolved_incidents = [inc for inc in filtered_incidents if inc["status"] == "resolved" and inc.get("resolved_at")]
    if resolved_incidents:
        total_resolution_time = 0
        for inc in resolved_incidents:
            created = datetime.fromisoformat(inc["created_at"].replace("Z", "+00:00"))
            resolved = datetime.fromisoformat(inc["resolved_at"].replace("Z", "+00:00"))
            total_resolution_time += (resolved - created).total_seconds() / 60
        mttr_minutes = total_resolution_time / len(resolved_incidents)
    else:
        mttr_minutes = 0.0
    
    # Auto-remediation rate
    completed_actions = len([act for act in remediation_actions if act["status"] == "completed"])
    auto_remediation_rate = completed_actions / max(total_incidents, 1)
    
    # System health based on last heartbeat
    def get_health_status(system):
        if not system.get("last_heartbeat"):
            return "critical"
        heartbeat_time = datetime.fromisoformat(system["last_heartbeat"].replace("Z", "+00:00"))
        time_diff = (now - heartbeat_time).total_seconds() / 60
        if time_diff <= 5:
            return "healthy"
        elif time_diff <= 15:
            return "warning"
        else:
            return "critical"
    
    # Get system health by domain (simulate mapping)
    system_health = {
        "Dialog": "healthy",
        "Batch": "healthy", 
        "Database": "warning",
        "RFC": "healthy"
    }
    
    # Override with actual system statuses if available
    for system in sap_systems:
        if system["status"] == "inactive":
            # Map system types to domains (simplified)
            if system["system_type"] == "S4HANA":
                system_health["Dialog"] = "critical"
            elif system["system_type"] == "BI4":
                system_health["Batch"] = "critical"
    
    # SLA compliance (simulate 95% baseline)
    sla_compliance = max(0.95 - (active_incidents * 0.05), 0.0)
    
    return {
        "total_incidents": total_incidents,
        "active_incidents": active_incidents,
        "mttr_minutes": round(mttr_minutes, 2),
        "auto_remediation_rate": round(min(auto_remediation_rate, 1.0), 3),
        "system_health": system_health,
        "sla_compliance": round(sla_compliance, 3)
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed SAP Systems first (needed for incident FK references)
    if not store[SAP_SYSTEMS_COLLECTION]:
        systems_data = [
            {
                "name": "Production S/4HANA",
                "system_id": "PRD",
                "system_type": "S4HANA",
                "host": "sap-prd.company.com",
                "port": 3300,
                "client": "100",
                "description": "Production S/4HANA system"
            },
            {
                "name": "BI/4 Analytics",
                "system_id": "BI4",
                "system_type": "BI4", 
                "host": "sap-bi.company.com",
                "port": 8080,
                "client": "200",
                "description": "Business Intelligence system"
            },
            {
                "name": "BTP Integration",
                "system_id": "BTP",
                "system_type": "BTP",
                "host": "btp.company.com",
                "port": 443,
                "client": "300",
                "description": "SAP Business Technology Platform"
            },
            {
                "name": "Process Mining",
                "system_id": "PM1",
                "system_type": "ProcessMining",
                "host": "pm.company.com", 
                "port": 8443,
                "client": "400",
                "description": "SAP Process Mining system"
            }
        ]
        
        for data in systems_data:
            from src.schemas import SapSystemCreate
            create_sap_system(store, SapSystemCreate(**data))
    
    # Get system IDs for incident creation
    system_ids = list(store[SAP_SYSTEMS_COLLECTION].keys())
    
    # Seed Incidents
    if not store[INCIDENTS_COLLECTION]:
        incidents_data = [
            {
                "title": "Dialog response time degradation",
                "description": "Users reporting slow response times in FI module",
                "severity": "P2",
                "sap_domain": "Dialog",
                "source_system_id": system_ids[0]
            },
            {
                "title": "Batch job failure - Daily accounting run",
                "description": "RSCMOVE job failing with dump STORAGE_PARAMETERS_WRONG_SET",
                "severity": "P1", 
                "sap_domain": "Batch",
                "source_system_id": system_ids[0]
            },
            {
                "title": "Database connection pool exhausted",
                "description": "Application server cannot acquire DB connections",
                "severity": "P1",
                "sap_domain": "Database", 
                "source_system_id": system_ids[0]
            },
            {
                "title": "RFC timeout in BTP integration",
                "description": "RFC calls from BTP to S/4HANA timing out",
                "severity": "P3",
                "sap_domain": "RFC",
                "source_system_id": system_ids[2]
            }
        ]
        
        for data in incidents_data:
            from src.schemas import IncidentCreate
            create_incident(store, IncidentCreate(**data))
    
    # Seed some remediation actions
    if not store[REMEDIATION_ACTIONS_COLLECTION]:
        incident_ids = list(store[INCIDENTS_COLLECTION].keys())
        if incident_ids:
            actions_data = [
                {
                    "incident_id": incident_ids[0],
                    "action_type": "restart_service",
                    "parameters": {"service_name": "SAP_DVEBMGS00"},
                    "requires_approval": False
                },
                {
                    "incident_id": incident_ids[1], 
                    "action_type": "clear_cache",
                    "parameters": {"cache_type": "program_buffer"},
                    "requires_approval": False
                }
            ]
            
            for data in actions_data:
                from src.schemas import RemediationExecute
                action_data = RemediationExecute(
                    action_type=data["action_type"],
                    parameters=data["parameters"],
                    requires_approval=data["requires_approval"]
                )
                execute_remediation(store, data["incident_id"], action_data)