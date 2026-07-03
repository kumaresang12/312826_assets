import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import IncidentRequest, ComplianceCheckRequest
from src.database import get_store

_AUDIT_LOGS_COLLECTION = "audit_logs"
_INCIDENTS_COLLECTION = "incidents"
_COMPLIANCE_CHECKS_COLLECTION = "compliance_checks"

# Audit Log Functions
def get_audit_logs(
    store: dict[str, Any],
    user_id: Optional[str] = None,
    action_type: Optional[str] = None,
    resource_type: Optional[str] = None,
    compliance_framework: Optional[str] = None,
    severity: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_AUDIT_LOGS_COLLECTION].values())
    
    # Apply filters
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if action_type:
        items = [i for i in items if i.get("action_type") == action_type]
    if resource_type:
        items = [i for i in items if i.get("resource_type") == resource_type]
    if compliance_framework:
        items = [i for i in items if i.get("compliance_framework") == compliance_framework]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if start_date:
        items = [i for i in items if i.get("timestamp") and i["timestamp"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("timestamp") and i["timestamp"].date() <= end_date]
    
    # Sort by timestamp DESC
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    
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

def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store[_AUDIT_LOGS_COLLECTION].get(log_id)

# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    today = datetime.utcnow().date()
    today_str = today.strftime("%Y%m%d")
    
    # Count existing incidents for today
    count = 0
    for incident in store[_INCIDENTS_COLLECTION].values():
        if incident.get("incident_number", "").startswith(f"INC-{today_str}-"):
            count += 1
    
    return f"INC-{today_str}-{count + 1:03d}"

def create_incident(store: dict[str, Any], data: IncidentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate detected_at is not in future
    if data.detected_at > now:
        data.detected_at = now
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        "title": data.title,
        "description": data.description,
        "incident_type": data.incident_type,
        "severity": data.severity,
        "status": data.status,
        "assigned_to": data.assigned_to,
        "detected_at": data.detected_at,
        "resolved_at": None,
        "affected_systems": data.affected_systems or [],
        "remediation_steps": data.remediation_steps,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_INCIDENTS_COLLECTION][record_id] = record
    return record

def get_incidents(
    store: dict[str, Any],
    status: Optional[str] = None,
    severity: Optional[str] = None,
    incident_type: Optional[str] = None,
    assigned_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_INCIDENTS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if incident_type:
        items = [i for i in items if i.get("incident_type") == incident_type]
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort by detected_at DESC
    items.sort(key=lambda i: i.get("detected_at") or datetime.min, reverse=True)
    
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
    return store[_INCIDENTS_COLLECTION].get(incident_id)

def update_incident(store: dict[str, Any], incident_id: str, data: IncidentRequest) -> Optional[dict]:
    record = store[_INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    old_status = record.get("status")
    
    # Update fields
    record.update({
        "title": data.title,
        "description": data.description,
        "incident_type": data.incident_type,
        "severity": data.severity,
        "status": data.status,
        "assigned_to": data.assigned_to,
        "detected_at": data.detected_at,
        "affected_systems": data.affected_systems or [],
        "remediation_steps": data.remediation_steps,
        "updated_at": now,
    })
    
    # Auto-set resolved_at when status changes to RESOLVED or CLOSED
    if data.status in ["RESOLVED", "CLOSED"] and old_status not in ["RESOLVED", "CLOSED"]:
        record["resolved_at"] = now
    elif data.status not in ["RESOLVED", "CLOSED"]:
        record["resolved_at"] = None
    
    return record

# Compliance Check Functions
def create_compliance_check(store: dict[str, Any], data: ComplianceCheckRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "framework": data.framework,
        "control_id": data.control_id,
        "control_category": data.control_category,
        "description": data.description,
        "check_script": data.check_script,
        "schedule": data.schedule,
        "enabled": data.enabled,
        "status": "NOT_TESTED",
        "last_run_at": None,
        "last_result": None,
        "notification_threshold": data.notification_threshold,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPLIANCE_CHECKS_COLLECTION][record_id] = record
    return record

def get_compliance_checks(
    store: dict[str, Any],
    framework: Optional[str] = None,
    status: Optional[str] = None,
    control_category: Optional[str] = None,
    last_run_after: Optional[date] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPLIANCE_CHECKS_COLLECTION].values())
    
    # Apply filters
    if framework:
        items = [i for i in items if i.get("framework") == framework]
    if status:
        items = [i for i in items if i.get("status") == status]
    if control_category:
        items = [i for i in items if i.get("control_category") == control_category]
    if last_run_after:
        items = [i for i in items if i.get("last_run_at") and i["last_run_at"].date() >= last_run_after]
    
    # Sort by framework, control_category, name
    items.sort(key=lambda i: (i.get("framework", ""), i.get("control_category", ""), i.get("name", "")))
    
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

def get_compliance_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    return store[_COMPLIANCE_CHECKS_COLLECTION].get(check_id)

def update_compliance_check(store: dict[str, Any], check_id: str, data: ComplianceCheckRequest) -> Optional[dict]:
    record = store[_COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    old_script = record.get("check_script")
    
    # Update fields (framework and control_id are immutable)
    record.update({
        "name": data.name,
        "control_category": data.control_category,
        "description": data.description,
        "check_script": data.check_script,
        "schedule": data.schedule,
        "enabled": data.enabled,
        "notification_threshold": data.notification_threshold,
        "updated_at": now,
    })
    
    # Reset status if check_script changed
    if data.check_script != old_script:
        record.update({
            "status": "NOT_TESTED",
            "last_run_at": None,
            "last_result": None,
        })
    
    return record

def run_compliance_check(store: dict[str, Any], check_id: str) -> Optional[dict]:
    record = store[_COMPLIANCE_CHECKS_COLLECTION].get(check_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    
    # Simulate check execution
    outcomes = ["PASSING", "FAILING", "WARNING"]
    weights = [0.6, 0.3, 0.1]  # Bias toward passing
    status = random.choices(outcomes, weights=weights)[0]
    
    result_messages = {
        "PASSING": "All security controls are properly configured and functioning.",
        "FAILING": "Critical security vulnerabilities detected that require immediate attention.",
        "WARNING": "Minor configuration issues found that should be addressed."
    }
    
    record.update({
        "status": status,
        "last_run_at": now,
        "last_result": result_messages[status],
        "updated_at": now,
    })
    
    return record

# Dashboard Functions
def get_dashboard_metrics(store: dict[str, Any], timeframe: str = "30d") -> dict:
    incidents = list(store[_INCIDENTS_COLLECTION].values())
    checks = list(store[_COMPLIANCE_CHECKS_COLLECTION].values())
    
    # Calculate timeframe cutoff
    now = datetime.utcnow()
    days_map = {"24h": 1, "7d": 7, "30d": 30, "90d": 90}
    days = days_map.get(timeframe, 30)
    cutoff = now - timedelta(days=days)
    
    # Filter incidents by timeframe
    timeframe_incidents = [i for i in incidents if i.get("detected_at", datetime.min) >= cutoff]
    
    # Calculate metrics
    total_incidents = len(timeframe_incidents)
    open_incidents = len([i for i in timeframe_incidents if i.get("status") in ["OPEN", "INVESTIGATING"]])
    critical_incidents = len([i for i in timeframe_incidents if i.get("severity") == "CRITICAL"])
    
    # Calculate compliance scores
    total_checks = len(checks)
    passing_checks = len([c for c in checks if c.get("status") == "PASSING"])
    compliance_score = (passing_checks / total_checks * 100) if total_checks > 0 else 0
    
    framework_scores = {}
    for framework in ["HIPAA", "PCI_DSS", "SOC2"]:
        framework_checks = [c for c in checks if c.get("framework") == framework]
        framework_passing = [c for c in framework_checks if c.get("status") == "PASSING"]
        framework_scores[framework] = (len(framework_passing) / len(framework_checks) * 100) if framework_checks else 0
    
    # Recent incidents (last 5)
    recent_incidents = sorted(incidents, key=lambda i: i.get("detected_at", datetime.min), reverse=True)[:5]
    
    # Top violations (failing checks)
    failing_checks = [c for c in checks if c.get("status") == "FAILING"]
    top_violations = [f"{c['framework']} - {c['control_category']}: {c['name']}" for c in failing_checks[:5]]
    
    return {
        "total_incidents": total_incidents,
        "open_incidents": open_incidents,
        "critical_incidents": critical_incidents,
        "compliance_score": round(compliance_score, 1),
        "framework_scores": {k: round(v, 1) for k, v in framework_scores.items()},
        "recent_incidents": recent_incidents,
        "top_violations": top_violations
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed audit logs
    if not store[_AUDIT_LOGS_COLLECTION]:
        now = datetime.utcnow()
        user_ids = [str(uuid.uuid4()) for _ in range(5)]
        
        audit_logs = [
            {
                "id": str(uuid.uuid4()),
                "user_id": user_ids[0],
                "action_type": "LOGIN",
                "resource_type": "User",
                "resource_id": user_ids[0],
                "timestamp": now - timedelta(hours=2),
                "ip_address": "192.168.1.100",
                "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "details": {"login_method": "password"},
                "compliance_framework": "HIPAA",
                "severity": "LOW",
                "created_at": now - timedelta(hours=2)
            },
            {
                "id": str(uuid.uuid4()),
                "user_id": user_ids[1],
                "action_type": "CREATE",
                "resource_type": "Patient",
                "resource_id": str(uuid.uuid4()),
                "timestamp": now - timedelta(hours=1),
                "ip_address": "192.168.1.101",
                "user_agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
                "details": {"fields_created": ["name", "dob", "ssn"]},
                "compliance_framework": "HIPAA",
                "severity": "MEDIUM",
                "created_at": now - timedelta(hours=1)
            },
            {
                "id": str(uuid.uuid4()),
                "user_id": user_ids[2],
                "action_type": "READ",
                "resource_type": "Payment",
                "resource_id": str(uuid.uuid4()),
                "timestamp": now - timedelta(minutes=30),
                "ip_address": "192.168.1.102",
                "user_agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
                "details": {"payment_amount": 150.00},
                "compliance_framework": "PCI_DSS",
                "severity": "HIGH",
                "created_at": now - timedelta(minutes=30)
            },
            {
                "id": str(uuid.uuid4()),
                "user_id": user_ids[3],
                "action_type": "UPDATE",
                "resource_type": "Security_Policy",
                "resource_id": str(uuid.uuid4()),
                "timestamp": now - timedelta(minutes=15),
                "ip_address": "192.168.1.103",
                "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0.4472.124",
                "details": {"policy_version": "v2.1"},
                "compliance_framework": "SOC2",
                "severity": "CRITICAL",
                "created_at": now - timedelta(minutes=15)
            }
        ]
        
        for log in audit_logs:
            store[_AUDIT_LOGS_COLLECTION][log["id"]] = log
    
    # Seed incidents
    if not store[_INCIDENTS_COLLECTION]:
        now = datetime.utcnow()
        user_ids = [str(uuid.uuid4()) for _ in range(3)]
        
        incidents = [
            {
                "id": str(uuid.uuid4()),
                "incident_number": "INC-20241201-001",
                "title": "Unauthorized Access to Patient Database",
                "description": "Suspicious login attempts detected on the patient database system from unknown IP addresses.",
                "incident_type": "UNAUTHORIZED_ACCESS",
                "severity": "HIGH",
                "status": "INVESTIGATING",
                "assigned_to": user_ids[0],
                "detected_at": now - timedelta(days=2),
                "resolved_at": None,
                "affected_systems": ["Patient DB", "Authentication Server"],
                "remediation_steps": "1. Change all database passwords\n2. Review access logs\n3. Implement additional MFA",
                "created_at": now - timedelta(days=2),
                "updated_at": now - timedelta(hours=6)
            },
            {
                "id": str(uuid.uuid4()),
                "incident_number": "INC-20241201-002",
                "title": "Credit Card Data Exposure",
                "description": "Potential exposure of credit card information due to misconfigured web server.",
                "incident_type": "DATA_BREACH",
                "severity": "CRITICAL",
                "status": "OPEN",
                "assigned_to": user_ids[1],
                "detected_at": now - timedelta(days=1),
                "resolved_at": None,
                "affected_systems": ["Payment Gateway", "Web Server"],
                "remediation_steps": "Immediate system isolation and forensic analysis required.",
                "created_at": now - timedelta(days=1),
                "updated_at": now - timedelta(hours=2)
            },
            {
                "id": str(uuid.uuid4()),
                "incident_number": "INC-20241130-001",
                "title": "Failed Backup Compliance Check",
                "description": "Automated backup verification failed, indicating potential data loss risk.",
                "incident_type": "COMPLIANCE_VIOLATION",
                "severity": "MEDIUM",
                "status": "RESOLVED",
                "assigned_to": user_ids[2],
                "detected_at": now - timedelta(days=3),
                "resolved_at": now - timedelta(hours=12),
                "affected_systems": ["Backup Server"],
                "remediation_steps": "Backup system reconfigured and tested successfully.",
                "created_at": now - timedelta(days=3),
                "updated_at": now - timedelta(hours=12)
            }
        ]
        
        for incident in incidents:
            store[_INCIDENTS_COLLECTION][incident["id"]] = incident
    
    # Seed compliance checks
    if not store[_COMPLIANCE_CHECKS_COLLECTION]:
        now = datetime.utcnow()
        
        checks = [
            {
                "id": str(uuid.uuid4()),
                "name": "Password Policy Enforcement",
                "framework": "HIPAA",
                "control_id": "164.308(a)(5)(ii)(D)",
                "control_category": "Access Control",
                "description": "Verify that password policies meet HIPAA requirements for complexity and rotation.",
                "check_script": "#!/bin/bash\n# Check password policy settings\ngrep -E '^(minlen|dcredit|ucredit|lcredit|ocredit)' /etc/security/pwquality.conf",
                "schedule": "DAILY",
                "enabled": True,
                "status": "PASSING",
                "last_run_at": now - timedelta(hours=6),
                "last_result": "All password policy requirements are properly configured.",
                "notification_threshold": "FAILURE",
                "created_at": now - timedelta(days=30),
                "updated_at": now - timedelta(hours=6)
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Encryption at Rest Verification",
                "framework": "PCI_DSS",
                "control_id": "3.4.1",
                "control_category": "Data Protection",
                "description": "Ensure all cardholder data is encrypted when stored.",
                "check_script": "#!/bin/bash\n# Verify database encryption\nmysql -e \"SHOW VARIABLES LIKE 'innodb_encrypt%';\"",
                "schedule": "WEEKLY",
                "enabled": True,
                "status": "FAILING",
                "last_run_at": now - timedelta(days=1),
                "last_result": "Database encryption is not enabled on all tables containing cardholder data.",
                "notification_threshold": "WARNING",
                "created_at": now - timedelta(days=45),
                "updated_at": now - timedelta(days=1)
            },
            {
                "id": str(uuid.uuid4()),
                "name": "User Access Review",
                "framework": "SOC2",
                "control_id": "CC6.1",
                "control_category": "Logical Access",
                "description": "Review and validate user access permissions quarterly.",
                "check_script": "#!/bin/bash\n# Generate user access report\nfor user in $(cut -d: -f1 /etc/passwd); do echo \"$user: $(groups $user)\"; done",
                "schedule": "MANUAL",
                "enabled": True,
                "status": "WARNING",
                "last_run_at": now - timedelta(days=7),
                "last_result": "Several users have excessive privileges that should be reviewed.",
                "notification_threshold": "ALL",
                "created_at": now - timedelta(days=60),
                "updated_at": now - timedelta(days=7)
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Network Segmentation Check",
                "framework": "HIPAA",
                "control_id": "164.312(e)(1)",
                "control_category": "Network Security",
                "description": "Verify proper network segmentation for PHI systems.",
                "check_script": "#!/bin/bash\n# Check firewall rules\niptables -L -n | grep -E '(ACCEPT|DROP|REJECT)'",
                "schedule": "HOURLY",
                "enabled": False,
                "status": "NOT_TESTED",
                "last_run_at": None,
                "last_result": None,
                "notification_threshold": "FAILURE",
                "created_at": now - timedelta(days=15),
                "updated_at": now - timedelta(days=10)
            }
        ]
        
        for check in checks:
            store[_COMPLIANCE_CHECKS_COLLECTION][check["id"]] = check