import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import ServiceRequest, ServiceUpdate, MilestoneRequest, MilestoneUpdate, DeploymentRequest, DeploymentUpdate
from src.database import get_store

_SERVICES_COLLECTION = "services"
_MILESTONES_COLLECTION = "milestones"
_DEPLOYMENTS_COLLECTION = "deployments"

# Service functions
def create_service(store: dict[str, Any], data: ServiceRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_SERVICES_COLLECTION][record_id] = record
    return record

def get_services(store: dict[str, Any], priority: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_SERVICES_COLLECTION].values())
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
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
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    return store[_SERVICES_COLLECTION].get(service_id)

def update_service(store: dict[str, Any], service_id: str, data: ServiceUpdate) -> Optional[dict]:
    record = store[_SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Update progress based on status
    if "status" in update_data:
        status = update_data["status"]
        if status == "not_started":
            record["progress_percentage"] = 0
        elif status == "in_progress":
            record["progress_percentage"] = 50
        elif status == "testing":
            record["progress_percentage"] = 80
        elif status == "completed":
            record["progress_percentage"] = 100
        elif status == "failed":
            record["progress_percentage"] = 0
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[_SERVICES_COLLECTION]:
        return False
    
    # Cascade delete related deployments
    deployments_to_delete = [
        dep_id for dep_id, dep in store[_DEPLOYMENTS_COLLECTION].items()
        if dep.get("service_id") == service_id
    ]
    for dep_id in deployments_to_delete:
        del store[_DEPLOYMENTS_COLLECTION][dep_id]
    
    del store[_SERVICES_COLLECTION][service_id]
    return True

# Milestone functions
def create_milestone(store: dict[str, Any], data: MilestoneRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_date": None,
        "status": "upcoming",
        "completion_percentage": 0,
        "is_overdue": data.target_date < today,
        "created_at": now,
        "updated_at": now,
    }
    store[_MILESTONES_COLLECTION][record_id] = record
    return record

def get_milestones(store: dict[str, Any], phase: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MILESTONES_COLLECTION].values())
    today = date.today()
    
    # Update is_overdue and status for all milestones
    for item in items:
        target_date = item.get("target_date")
        if isinstance(target_date, str):
            target_date = date.fromisoformat(target_date)
        item["is_overdue"] = target_date < today and item.get("status") != "completed"
        if item["is_overdue"] and item.get("status") not in ["completed", "overdue"]:
            item["status"] = "overdue"
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by target_date ASC
    items.sort(key=lambda i: i.get("target_date", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_milestone(store: dict[str, Any], milestone_id: str) -> Optional[dict]:
    milestone = store[_MILESTONES_COLLECTION].get(milestone_id)
    if not milestone:
        return None
    
    # Update computed fields
    today = date.today()
    target_date = milestone.get("target_date")
    if isinstance(target_date, str):
        target_date = date.fromisoformat(target_date)
    milestone["is_overdue"] = target_date < today and milestone.get("status") != "completed"
    
    return milestone

def update_milestone(store: dict[str, Any], milestone_id: str, data: MilestoneUpdate) -> Optional[dict]:
    record = store[_MILESTONES_COLLECTION].get(milestone_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    # Update computed fields
    today = date.today()
    target_date = record.get("target_date")
    if isinstance(target_date, str):
        target_date = date.fromisoformat(target_date)
    record["is_overdue"] = target_date < today and record.get("status") != "completed"
    
    if record["is_overdue"] and record.get("status") not in ["completed", "overdue"]:
        record["status"] = "overdue"
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_milestone(store: dict[str, Any], milestone_id: str) -> bool:
    if milestone_id not in store[_MILESTONES_COLLECTION]:
        return False
    del store[_MILESTONES_COLLECTION][milestone_id]
    return True

# Deployment functions
def create_deployment(store: dict[str, Any], data: DeploymentRequest) -> dict:
    # Validate service exists
    if data.service_id not in store[_SERVICES_COLLECTION]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Service not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    service = store[_SERVICES_COLLECTION][data.service_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "service_name": service.get("name", ""),
        "status": "pending",
        "started_at": None,
        "completed_at": None,
        "duration_minutes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEPLOYMENTS_COLLECTION][record_id] = record
    return record

def get_deployments(store: dict[str, Any], service_id: str = None, environment: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEPLOYMENTS_COLLECTION].values())
    
    # Add service_name to each deployment
    for item in items:
        service = store[_SERVICES_COLLECTION].get(item.get("service_id"))
        item["service_name"] = service.get("name", "") if service else ""
        
        # Calculate duration_minutes
        started_at = item.get("started_at")
        completed_at = item.get("completed_at")
        if started_at and completed_at:
            if isinstance(started_at, str):
                started_at = datetime.fromisoformat(started_at.replace('Z', '+00:00'))
            if isinstance(completed_at, str):
                completed_at = datetime.fromisoformat(completed_at.replace('Z', '+00:00'))
            duration = completed_at - started_at
            item["duration_minutes"] = int(duration.total_seconds() / 60)
        else:
            item["duration_minutes"] = None
    
    # Filter by service_id
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at DESC
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size
    }

def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    deployment = store[_DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not deployment:
        return None
    
    # Add service_name
    service = store[_SERVICES_COLLECTION].get(deployment.get("service_id"))
    deployment["service_name"] = service.get("name", "") if service else ""
    
    # Calculate duration_minutes
    started_at = deployment.get("started_at")
    completed_at = deployment.get("completed_at")
    if started_at and completed_at:
        if isinstance(started_at, str):
            started_at = datetime.fromisoformat(started_at.replace('Z', '+00:00'))
        if isinstance(completed_at, str):
            completed_at = datetime.fromisoformat(completed_at.replace('Z', '+00:00'))
        duration = completed_at - started_at
        deployment["duration_minutes"] = int(duration.total_seconds() / 60)
    else:
        deployment["duration_minutes"] = None
    
    return deployment

def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    record = store[_DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate service_id if provided
    if "service_id" in update_data:
        if update_data["service_id"] not in store[_SERVICES_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Service not found")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set timestamps based on status
    if "status" in update_data:
        status = update_data["status"]
        now = datetime.utcnow()
        
        if status == "deploying" and not record.get("started_at"):
            record["started_at"] = now
        elif status in ["success", "failed", "rolled_back"] and not record.get("completed_at"):
            record["completed_at"] = now
    
    # Update service_name
    service = store[_SERVICES_COLLECTION].get(record.get("service_id"))
    record["service_name"] = service.get("name", "") if service else ""
    
    # Calculate duration_minutes
    started_at = record.get("started_at")
    completed_at = record.get("completed_at")
    if started_at and completed_at:
        if isinstance(started_at, str):
            started_at = datetime.fromisoformat(started_at.replace('Z', '+00:00'))
        if isinstance(completed_at, str):
            completed_at = datetime.fromisoformat(completed_at.replace('Z', '+00:00'))
        duration = completed_at - started_at
        record["duration_minutes"] = int(duration.total_seconds() / 60)
    else:
        record["duration_minutes"] = None
    
    record["updated_at"] = datetime.utcnow()
    return record

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    services = list(store[_SERVICES_COLLECTION].values())
    milestones = list(store[_MILESTONES_COLLECTION].values())
    deployments = list(store[_DEPLOYMENTS_COLLECTION].values())
    
    # Service stats
    total_services = len(services)
    completed_services = sum(1 for s in services if s.get("status") == "completed")
    in_progress_services = sum(1 for s in services if s.get("status") == "in_progress")
    not_started_services = sum(1 for s in services if s.get("status") == "not_started")
    
    # Overall progress
    if total_services > 0:
        total_progress = sum(s.get("progress_percentage", 0) for s in services)
        overall_progress_percentage = int(total_progress / total_services)
    else:
        overall_progress_percentage = 0
    
    # Milestone stats
    total_milestones = len(milestones)
    completed_milestones = sum(1 for m in milestones if m.get("status") == "completed")
    
    # Count overdue milestones
    today = date.today()
    overdue_milestones = 0
    for milestone in milestones:
        target_date = milestone.get("target_date")
        if isinstance(target_date, str):
            target_date = date.fromisoformat(target_date)
        if target_date < today and milestone.get("status") != "completed":
            overdue_milestones += 1
    
    # Deployment stats (recent = last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    recent_deployments = sum(
        1 for d in deployments
        if d.get("created_at") and d["created_at"] >= thirty_days_ago
    )
    
    successful_deployments = sum(1 for d in deployments if d.get("status") == "success")
    failed_deployments = sum(1 for d in deployments if d.get("status") == "failed")
    
    return {
        "total_services": total_services,
        "completed_services": completed_services,
        "in_progress_services": in_progress_services,
        "not_started_services": not_started_services,
        "overall_progress_percentage": overall_progress_percentage,
        "total_milestones": total_milestones,
        "completed_milestones": completed_milestones,
        "overdue_milestones": overdue_milestones,
        "recent_deployments": recent_deployments,
        "successful_deployments": successful_deployments,
        "failed_deployments": failed_deployments,
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed services
    if not store[_SERVICES_COLLECTION]:
        services_data = [
            {
                "name": "User Authentication Service",
                "description": "Legacy Java EE authentication system using EJB and JPA",
                "priority": "1",
                "complexity_score": 7,
                "java_ee_components": "Session Beans, JPA Entities, JAX-RS endpoints",
                "target_architecture": "FastAPI with JWT authentication and SQLAlchemy",
                "estimated_effort_days": 45,
                "assigned_team": "Backend Team Alpha"
            },
            {
                "name": "Order Management System",
                "description": "Complex order processing with message queues",
                "priority": "2",
                "complexity_score": 9,
                "java_ee_components": "Message-Driven Beans, JMS, JPA, CDI",
                "target_architecture": "FastAPI with Redis queues and async processing",
                "estimated_effort_days": 80,
                "assigned_team": "Backend Team Beta"
            },
            {
                "name": "Notification Service",
                "description": "Email and SMS notification system",
                "priority": "3",
                "complexity_score": 4,
                "java_ee_components": "Stateless Session Beans, JAX-RS",
                "target_architecture": "FastAPI with Celery for async notifications",
                "estimated_effort_days": 25,
                "assigned_team": "Backend Team Alpha"
            },
            {
                "name": "Reporting Engine",
                "description": "Business intelligence and reporting system",
                "priority": "2",
                "complexity_score": 8,
                "java_ee_components": "Stateful Session Beans, JPQL, JAX-WS",
                "target_architecture": "FastAPI with Pandas and async report generation",
                "estimated_effort_days": 60,
                "assigned_team": "Data Team"
            }
        ]
        
        for service_data in services_data:
            create_service(store, ServiceRequest(**service_data))
    
    # Seed milestones
    if not store[_MILESTONES_COLLECTION]:
        today = date.today()
        milestones_data = [
            {
                "title": "Infrastructure Setup Complete",
                "description": "Container orchestration, CI/CD pipelines, and monitoring setup",
                "phase": "infrastructure",
                "target_date": today + timedelta(days=30),
                "deliverables": "Kubernetes cluster, Jenkins pipelines, Prometheus monitoring",
                "success_criteria": "All services can be deployed automatically with full observability"
            },
            {
                "title": "Pilot Service Migration",
                "description": "Complete migration of notification service as proof of concept",
                "phase": "pilot",
                "target_date": today + timedelta(days=60),
                "deliverables": "Notification service in Python, performance benchmarks",
                "success_criteria": "Feature parity with Java version, 99.9% uptime"
            },
            {
                "title": "Core Services Migration",
                "description": "Migration of authentication and order management systems",
                "phase": "core_migration",
                "target_date": today + timedelta(days=120),
                "deliverables": "Auth service and Order service in Python",
                "success_criteria": "All critical business functions operational"
            },
            {
                "title": "Production Cutover",
                "description": "Full production deployment and legacy system decommission",
                "phase": "production",
                "target_date": today + timedelta(days=180),
                "deliverables": "All services running in production, legacy systems retired",
                "success_criteria": "Zero downtime migration, performance targets met"
            }
        ]
        
        for milestone_data in milestones_data:
            create_milestone(store, MilestoneRequest(**milestone_data))
    
    # Seed deployments
    if not store[_DEPLOYMENTS_COLLECTION]:
        services = list(store[_SERVICES_COLLECTION].values())
        if services:
            deployments_data = [
                {
                    "service_id": services[0]["id"],
                    "environment": "development",
                    "version": "v1.0.0",
                    "deployment_type": "rolling",
                    "rollout_percentage": 100,
                    "notes": "Initial development deployment"
                },
                {
                    "service_id": services[0]["id"],
                    "environment": "staging",
                    "version": "v1.0.1",
                    "deployment_type": "blue_green",
                    "rollout_percentage": 100,
                    "notes": "Pre-production testing with bug fixes"
                },
                {
                    "service_id": services[1]["id"],
                    "environment": "development",
                    "version": "v0.8.0",
                    "deployment_type": "canary",
                    "rollout_percentage": 25,
                    "notes": "Canary deployment for order service testing"
                }
            ]
            
            for deployment_data in deployments_data:
                create_deployment(store, DeploymentRequest(**deployment_data))