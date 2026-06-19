import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WorkloadCreate, WorkloadUpdate,
    ValidationCreate, ValidationUpdate,
    ConfigurationCreate, ConfigurationUpdate
)
from src.database import get_store

_WORKLOADS = "workloads"
_VALIDATIONS = "validations"
_CONFIGURATIONS = "configurations"


def _next_workload_number(store: dict[str, Any]) -> str:
    count = len(store[_WORKLOADS])
    return f"WL-{count + 1:03d}"


def _compute_validation_counts(store: dict[str, Any], workload_id: str) -> tuple[int, int]:
    validations = [v for v in store[_VALIDATIONS].values() if v.get("workload_id") == workload_id]
    total = len(validations)
    passed = sum(1 for v in validations if v.get("status") == "passed")
    return total, passed


def _enrich_workload(store: dict[str, Any], workload: dict) -> dict:
    validation_count, passed_validations = _compute_validation_counts(store, workload["id"])
    return {
        **workload,
        "validation_count": validation_count,
        "passed_validations": passed_validations
    }


def _get_workload_name(store: dict[str, Any], workload_id: str) -> str:
    workload = store[_WORKLOADS].get(workload_id)
    return workload.get("name", "") if workload else ""


# Workload functions
def create_workload(store: dict[str, Any], data: WorkloadCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    workload_number = _next_workload_number(store)
    
    record = {
        "id": record_id,
        "workload_number": workload_number,
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_WORKLOADS][record_id] = record
    return _enrich_workload(store, record)


def get_workload(store: dict[str, Any], workload_id: str) -> Optional[dict]:
    record = store[_WORKLOADS].get(workload_id)
    if not record:
        return None
    return _enrich_workload(store, record)


def get_workloads(
    store: dict[str, Any],
    search: str = None,
    wave: str = None,
    status: str = None,
    migration_pattern: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_WORKLOADS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by migration_pattern
    if migration_pattern:
        items = [i for i in items if i.get("migration_pattern") == migration_pattern]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with validation counts
    enriched = [_enrich_workload(store, w) for w in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_workload(store: dict[str, Any], workload_id: str, data: WorkloadUpdate) -> Optional[dict]:
    record = store[_WORKLOADS].get(workload_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "workload_number":  # workload_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_workload(store, record)


def delete_workload(store: dict[str, Any], workload_id: str) -> bool:
    if workload_id not in store[_WORKLOADS]:
        return False
    
    # Cascade delete validations
    validation_ids_to_delete = [
        v_id for v_id, v in store[_VALIDATIONS].items()
        if v.get("workload_id") == workload_id
    ]
    for v_id in validation_ids_to_delete:
        del store[_VALIDATIONS][v_id]
    
    # Cascade delete configurations
    config_ids_to_delete = [
        c_id for c_id, c in store[_CONFIGURATIONS].items()
        if c.get("workload_id") == workload_id
    ]
    for c_id in config_ids_to_delete:
        del store[_CONFIGURATIONS][c_id]
    
    del store[_WORKLOADS][workload_id]
    return True


# Validation functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "completed_date": None,
        "result_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATIONS][record_id] = record
    
    return {
        **record,
        "workload_name": _get_workload_name(store, data.workload_id)
    }


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    return {
        **record,
        "workload_name": _get_workload_name(store, record.get("workload_id", ""))
    }


def get_validations(
    store: dict[str, Any],
    workload_id: str = None,
    validation_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATIONS].values())
    
    # Filter by workload_id
    if workload_id:
        items = [i for i in items if i.get("workload_id") == workload_id]
    
    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with workload_name
    enriched = [
        {**v, "workload_name": _get_workload_name(store, v.get("workload_id", ""))}
        for v in paginated
    ]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_validation(store: dict[str, Any], validation_id: str, data: ValidationUpdate) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set completed_date if status changes to passed/failed and not already set
    if "status" in update_data and update_data["status"] in ["passed", "failed"]:
        if not record.get("completed_date") and "completed_date" not in update_data:
            update_data["completed_date"] = date.today()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "workload_name": _get_workload_name(store, record.get("workload_id", ""))
    }


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


# Configuration functions
def _increment_version(version: str) -> str:
    try:
        parts = version.split(".")
        if len(parts) >= 2:
            major = parts[0]
            minor = int(parts[1]) + 1
            return f"{major}.{minor}"
        return f"{version}.1"
    except (ValueError, IndexError):
        return "1.1"


def create_configuration(store: dict[str, Any], data: ConfigurationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    data_dict = data.model_dump()
    if not data_dict.get("version"):
        data_dict["version"] = "1.0"
    
    record = {
        "id": record_id,
        **data_dict,
        "created_at": now,
        "updated_at": now,
    }
    store[_CONFIGURATIONS][record_id] = record
    
    return {
        **record,
        "workload_name": _get_workload_name(store, data.workload_id)
    }


def get_configuration(store: dict[str, Any], configuration_id: str) -> Optional[dict]:
    record = store[_CONFIGURATIONS].get(configuration_id)
    if not record:
        return None
    return {
        **record,
        "workload_name": _get_workload_name(store, record.get("workload_id", ""))
    }


def get_configurations(
    store: dict[str, Any],
    workload_id: str = None,
    doc_type: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_CONFIGURATIONS].values())
    
    # Filter by workload_id
    if workload_id:
        items = [i for i in items if i.get("workload_id") == workload_id]
    
    # Filter by doc_type
    if doc_type:
        items = [i for i in items if i.get("doc_type") == doc_type]
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, date):
            return val
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with workload_name
    enriched = [
        {**c, "workload_name": _get_workload_name(store, c.get("workload_id", ""))}
        for c in paginated
    ]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_configuration(store: dict[str, Any], configuration_id: str, data: ConfigurationUpdate) -> Optional[dict]:
    record = store[_CONFIGURATIONS].get(configuration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-increment version if content changes and version not explicitly set
    if "content" in update_data and "version" not in update_data:
        current_version = record.get("version", "1.0")
        update_data["version"] = _increment_version(current_version)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "workload_name": _get_workload_name(store, record.get("workload_id", ""))
    }


def delete_configuration(store: dict[str, Any], configuration_id: str) -> bool:
    if configuration_id not in store[_CONFIGURATIONS]:
        return False
    del store[_CONFIGURATIONS][configuration_id]
    return True


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    workloads = list(store[_WORKLOADS].values())
    validations = list(store[_VALIDATIONS].values())
    configurations = list(store[_CONFIGURATIONS].values())
    
    # Workloads by status
    workloads_by_status = {
        "pending": 0,
        "in_progress": 0,
        "validating": 0,
        "completed": 0,
        "failed": 0
    }
    for w in workloads:
        status = w.get("status")
        if status in workloads_by_status:
            workloads_by_status[status] += 1
    
    # Workloads by wave
    workloads_by_wave = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0
    }
    for w in workloads:
        wave = w.get("wave")
        if wave in workloads_by_wave:
            workloads_by_wave[wave] += 1
    
    # Validation counts
    validations_passed = sum(1 for v in validations if v.get("status") == "passed")
    validations_failed = sum(1 for v in validations if v.get("status") == "failed")
    validations_pending = sum(1 for v in validations if v.get("status") in ["not_started", "in_progress", "blocked"])
    
    return {
        "total_workloads": len(workloads),
        "workloads_by_status": workloads_by_status,
        "workloads_by_wave": workloads_by_wave,
        "total_validations": len(validations),
        "validations_passed": validations_passed,
        "validations_failed": validations_failed,
        "validations_pending": validations_pending,
        "total_configurations": len(configurations)
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_WORKLOADS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create workloads
    w1_data = WorkloadCreate(
        name="Customer Portal Migration",
        description="Migrate legacy customer portal to AWS cloud infrastructure",
        wave="wave_1",
        migration_pattern="replatform",
        source_system="On-premise IIS Server",
        source_details="Windows Server 2016, .NET Framework 4.6",
        target_service="AWS Elastic Beanstalk",
        target_region="us-east-1",
        target_date=today + timedelta(days=30),
        assigned_team="Cloud Migration Team Alpha",
        notes="High priority - customer facing application"
    )
    w1 = create_workload(store, w1_data)
    
    w2_data = WorkloadCreate(
        name="Data Warehouse ETL Pipeline",
        description="Migrate ETL pipeline to cloud-native solution",
        wave="wave_2",
        migration_pattern="rearchitect",
        source_system="Oracle Database Server",
        source_details="Oracle 12c with custom PL/SQL procedures",
        target_service="AWS Glue + Redshift",
        target_region="us-west-2",
        target_date=today + timedelta(days=60),
        assigned_team="Data Engineering Team",
        notes="Requires data validation and parallel run"
    )
    w2 = create_workload(store, w2_data)
    
    w3_data = WorkloadCreate(
        name="Internal HR System",
        description="Lift and shift HR application to cloud",
        wave="wave_1",
        migration_pattern="rehost",
        source_system="VMware Virtual Machine",
        source_details="RHEL 7, Java 8, Tomcat 8",
        target_service="AWS EC2",
        target_region="us-east-1",
        target_date=today + timedelta(days=14),
        assigned_team="Cloud Migration Team Beta"
    )
    w3 = create_workload(store, w3_data)
    
    w4_data = WorkloadCreate(
        name="Payment Processing Service",
        description="Modernize payment service with container architecture",
        wave="wave_3",
        migration_pattern="refactor",
        source_system="Physical Server Farm",
        source_details="Bare metal servers running Node.js microservices",
        target_service="AWS EKS",
        target_region="us-east-1",
        target_date=today + timedelta(days=90),
        assigned_team="Platform Engineering",
        notes="PCI compliance required"
    )
    w4 = create_workload(store, w4_data)
    
    # Update some workload statuses
    update_workload(store, w1["id"], WorkloadUpdate(status="in_progress"))
    update_workload(store, w3["id"], WorkloadUpdate(status="validating"))
    
    # Create validations
    v1_data = ValidationCreate(
        workload_id=w1["id"],
        validation_type="performance",
        title="Load Testing - Customer Portal",
        description="Validate response times under 1000 concurrent users",
        acceptance_criteria="P95 response time < 500ms, zero errors under load",
        scheduled_date=today + timedelta(days=25),
        assigned_to="John Smith"
    )
    v1 = create_validation(store, v1_data)
    
    v2_data = ValidationCreate(
        workload_id=w1["id"],
        validation_type="security",
        title="Security Assessment - Customer Portal",
        description="Conduct penetration testing and vulnerability scan",
        acceptance_criteria="No critical or high vulnerabilities",
        scheduled_date=today + timedelta(days=20),
        assigned_to="Security Team"
    )
    v2 = create_validation(store, v2_data)
    
    v3_data = ValidationCreate(
        workload_id=w3["id"],
        validation_type="uat",
        title="User Acceptance Testing - HR System",
        description="End-user validation of all HR functions",
        acceptance_criteria="All test cases passed, sign-off from HR department",
        scheduled_date=today + timedelta(days=10),
        assigned_to="HR Business Analyst"
    )
    create_validation(store, v3_data)
    update_validation(store, v1["id"], ValidationUpdate(status="in_progress"))
    update_validation(store, v2["id"], ValidationUpdate(status="passed"))
    
    v4_data = ValidationCreate(
        workload_id=w2["id"],
        validation_type="parallel_run",
        title="Data Validation - ETL Pipeline",
        description="Run parallel ETL processes and compare outputs",
        acceptance_criteria="100% data accuracy between source and target",
        scheduled_date=today + timedelta(days=55),
        assigned_to="Data QA Team"
    )
    create_validation(store, v4_data)
    
    v5_data = ValidationCreate(
        workload_id=w4["id"],
        validation_type="disaster_recovery",
        title="DR Testing - Payment Service",
        description="Validate failover to secondary region",
        acceptance_criteria="RTO < 15 minutes, RPO < 1 minute",
        scheduled_date=today + timedelta(days=85),
        assigned_to="SRE Team"
    )
    create_validation(store, v5_data)
    
    # Create configurations
    c1_data = ConfigurationCreate(
        workload_id=w1["id"],
        doc_type="iac_template",
        title="Customer Portal Terraform Configuration",
        content="""
resource "aws_elastic_beanstalk_application" "customer_portal" {
  name        = "customer-portal"
  description = "Customer Portal Application"
}

resource "aws_elastic_beanstalk_environment" "production" {
  name                = "customer-portal-prod"
  application         = aws_elastic_beanstalk_application.customer_portal.name
  solution_stack_name = "64bit Amazon Linux 2 v5.8.0 running .NET Core"
}
""",
        version="1.0"
    )
    create_configuration(store, c1_data)
    
    c2_data = ConfigurationCreate(
        workload_id=w1["id"],
        doc_type="security_policy",
        title="Customer Portal Security Policy",
        content="""
# Security Policy for Customer Portal Migration

## Access Control
- All access via AWS IAM roles
- MFA required for admin access
- Least privilege principle enforced

## Network Security
- Application runs in private subnet
- WAF enabled on ALB
- Security groups restrict traffic to necessary ports only

## Data Protection
- All data encrypted at rest using AWS KMS
- TLS 1.2 minimum for data in transit
- PII data masked in logs
""",
        version="1.0"
    )
    create_configuration(store, c2_data)
    
    c3_data = ConfigurationCreate(
        workload_id=w3["id"],
        doc_type="runbook",
        title="HR System Migration Runbook",
        content="""
# HR System Migration Runbook

## Pre-Migration Checklist
1. Verify backup completion
2. Notify stakeholders
3. Freeze change requests

## Migration Steps
1. Create AMI from source VM
2. Import AMI to AWS
3. Launch EC2 instance
4. Update DNS records
5. Validate connectivity

## Post-Migration Validation
1. Application health check
2. Database connectivity test
3. User authentication test
4. Rollback procedure if needed
""",
        version="1.2"
    )
    create_configuration(store, c3_data)
    
    c4_data = ConfigurationCreate(
        workload_id=w2["id"],
        doc_type="network_diagram",
        title="ETL Pipeline Network Architecture",
        content="""
# ETL Pipeline Network Architecture

## Source Environment
- Oracle DB in on-premise datacenter
- Connected via AWS Direct Connect

## Target Environment
- VPC: 10.0.0.0/16
- Private Subnets: 10.0.1.0/24, 10.0.2.0/24
- AWS Glue jobs in private subnet
- Redshift cluster in dedicated subnet
- S3 buckets for staging data

## Data Flow
1. Direct Connect → Transit Gateway
2. Transit Gateway → VPC
3. Glue extracts from Oracle
4. Data staged in S3
5. Glue transforms and loads to Redshift
""",
        version="2.0"
    )
    create_configuration(store, c4_data)