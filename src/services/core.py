import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    MigrationPhaseRequest, ServiceRequest, DeploymentRequest,
    MigrationPhaseUpdate, ServiceUpdate, DeploymentUpdate
)
from src.database import get_store

# Collection names
MIGRATION_PHASES_COLLECTION = "migration_phases"
SERVICES_COLLECTION = "services"
DEPLOYMENTS_COLLECTION = "deployments"

# Migration Phase functions
def create_migration_phase(store: dict[str, Any], data: MigrationPhaseRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "progress_percentage": 0,
        "service_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[MIGRATION_PHASES_COLLECTION][record_id] = record
    return _enrich_migration_phase(store, record)

def get_migration_phases(store: dict[str, Any], status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MIGRATION_PHASES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Calculate computed fields for each phase
    enriched_items = [_enrich_migration_phase(store, item) for item in items]
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_migration_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store[MIGRATION_PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    return _enrich_migration_phase(store, record)

def update_migration_phase(store: dict[str, Any], phase_id: str, data: MigrationPhaseRequest) -> Optional[dict]:
    record = store[MIGRATION_PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    # Update fields
    update_data = data.model_dump()
    update_data["start_date"] = data.start_date.isoformat()
    update_data["end_date"] = data.end_date.isoformat()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_migration_phase(store, record)

def delete_migration_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store[MIGRATION_PHASES_COLLECTION]:
        return False
    del store[MIGRATION_PHASES_COLLECTION][phase_id]
    return True

def _enrich_migration_phase(store: dict[str, Any], phase: dict) -> dict:
    """Add computed fields to migration phase"""
    phase_id = phase["id"]
    
    # Count services in this phase
    services = [s for s in store[SERVICES_COLLECTION].values() if s.get("phase_id") == phase_id]
    service_count = len(services)
    
    # Calculate progress percentage
    if service_count == 0:
        progress_percentage = 0
    else:
        migrated_count = len([s for s in services if s.get("migration_status") == "migrated"])
        progress_percentage = int((migrated_count / service_count) * 100)
    
    result = phase.copy()
    result["service_count"] = service_count
    result["progress_percentage"] = progress_percentage
    
    # Convert date strings back to date objects for response
    if isinstance(result.get("start_date"), str):
        result["start_date"] = datetime.fromisoformat(result["start_date"]).date()
    if isinstance(result.get("end_date"), str):
        result["end_date"] = datetime.fromisoformat(result["end_date"]).date()
    
    return result

# Service functions
def create_service(store: dict[str, Any], data: ServiceRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "deployment_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[SERVICES_COLLECTION][record_id] = record
    return _enrich_service(store, record)

def get_services(store: dict[str, Any], service_type: str = None, migration_status: str = None, 
                phase_id: str = None, search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SERVICES_COLLECTION].values())
    
    # Apply filters
    if service_type:
        items = [i for i in items if i.get("service_type") == service_type]
    
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or 
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with computed fields
    enriched_items = [_enrich_service(store, item) for item in items]
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_service(store: dict[str, Any], service_id: str) -> Optional[dict]:
    record = store[SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    return _enrich_service(store, record)

def update_service(store: dict[str, Any], service_id: str, data: ServiceRequest) -> Optional[dict]:
    record = store[SERVICES_COLLECTION].get(service_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_service(store, record)

def delete_service(store: dict[str, Any], service_id: str) -> bool:
    if service_id not in store[SERVICES_COLLECTION]:
        return False
    
    # Cascade delete deployments
    deployments_to_delete = [d_id for d_id, d in store[DEPLOYMENTS_COLLECTION].items() 
                           if d.get("service_id") == service_id]
    for d_id in deployments_to_delete:
        del store[DEPLOYMENTS_COLLECTION][d_id]
    
    del store[SERVICES_COLLECTION][service_id]
    return True

def get_services_by_phase(store: dict[str, Any], phase_id: str) -> list[dict]:
    """Helper function to get all services for a phase"""
    return [s for s in store[SERVICES_COLLECTION].values() if s.get("phase_id") == phase_id]

def _enrich_service(store: dict[str, Any], service: dict) -> dict:
    """Add computed fields to service"""
    service_id = service["id"]
    phase_id = service.get("phase_id")
    
    # Get phase name
    phase_name = ""
    if phase_id:
        phase = store[MIGRATION_PHASES_COLLECTION].get(phase_id)
        if phase:
            phase_name = phase.get("name", "")
    
    # Count deployments for this service
    deployment_count = len([d for d in store[DEPLOYMENTS_COLLECTION].values() 
                          if d.get("service_id") == service_id])
    
    result = service.copy()
    result["phase_name"] = phase_name
    result["deployment_count"] = deployment_count
    
    return result

# Deployment functions
def create_deployment(store: dict[str, Any], data: DeploymentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "started_at": now if data.status == "in_progress" else None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEPLOYMENTS_COLLECTION][record_id] = record
    return _enrich_deployment(store, record)

def get_deployments(store: dict[str, Any], service_id: str = None, environment: str = None, 
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPLOYMENTS_COLLECTION].values())
    
    # Apply filters
    if service_id:
        items = [i for i in items if i.get("service_id") == service_id]
    
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with computed fields
    enriched_items = [_enrich_deployment(store, item) for item in items]
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total
    }

def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    return _enrich_deployment(store, record)

def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentRequest) -> Optional[dict]:
    record = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if not record:
        return None
    
    old_status = record.get("status")
    new_status = data.status
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Auto-update timestamps based on status transitions
    if old_status != "in_progress" and new_status == "in_progress":
        record["started_at"] = datetime.utcnow()
    
    if new_status in ["success", "failed", "rolled_back"] and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    
    return _enrich_deployment(store, record)

def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    if deployment_id not in store[DEPLOYMENTS_COLLECTION]:
        return False
    del store[DEPLOYMENTS_COLLECTION][deployment_id]
    return True

def _enrich_deployment(store: dict[str, Any], deployment: dict) -> dict:
    """Add computed fields to deployment"""
    service_id = deployment.get("service_id")
    
    # Get service name
    service_name = ""
    if service_id:
        service = store[SERVICES_COLLECTION].get(service_id)
        if service:
            service_name = service.get("name", "")
    
    result = deployment.copy()
    result["service_name"] = service_name
    
    return result

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed migration phases
    if not store[MIGRATION_PHASES_COLLECTION]:
        today = date.today()
        
        phase1_data = MigrationPhaseRequest(
            name="Legacy API Migration",
            description="Migrate legacy REST APIs to modern microservices architecture",
            start_date=today,
            end_date=today + timedelta(days=90),
            status="in_progress",
            success_criteria="All APIs migrated with zero downtime and <100ms response time"
        )
        phase1 = create_migration_phase(store, phase1_data)
        
        phase2_data = MigrationPhaseRequest(
            name="Data Layer Modernization",
            description="Migrate from monolithic database to distributed data services",
            start_date=today + timedelta(days=60),
            end_date=today + timedelta(days=180),
            status="planning",
            success_criteria="Data consistency maintained with improved performance"
        )
        phase2 = create_migration_phase(store, phase2_data)
        
        phase3_data = MigrationPhaseRequest(
            name="Frontend Service Migration",
            description="Migrate frontend services to cloud-native architecture",
            start_date=today + timedelta(days=120),
            end_date=today + timedelta(days=210),
            status="planning",
            success_criteria="All frontend services running on Kubernetes with auto-scaling"
        )
        phase3 = create_migration_phase(store, phase3_data)
        
        # Seed services
        service1_data = ServiceRequest(
            name="User Authentication API",
            description="Core authentication and authorization service",
            service_type="stateless",
            phase_id=phase1["id"],
            migration_status="migrated",
            legacy_component="auth-service-v1",
            target_framework="FastAPI",
            estimated_effort_days=15
        )
        service1 = create_service(store, service1_data)
        
        service2_data = ServiceRequest(
            name="Order Processing Service",
            description="Handles order creation, modification, and fulfillment",
            service_type="stateful",
            phase_id=phase1["id"],
            migration_status="in_progress",
            legacy_component="order-service-legacy",
            target_framework="Spring Boot",
            estimated_effort_days=25
        )
        service2 = create_service(store, service2_data)
        
        service3_data = ServiceRequest(
            name="Customer Data Repository",
            description="Customer information and profile management",
            service_type="data_access",
            phase_id=phase2["id"],
            migration_status="pending",
            legacy_component="customer-db-service",
            target_framework="GraphQL API",
            estimated_effort_days=20
        )
        service3 = create_service(store, service3_data)
        
        service4_data = ServiceRequest(
            name="Payment Gateway Integration",
            description="External payment processing integration service",
            service_type="stateless",
            phase_id=phase1["id"],
            migration_status="migrated",
            legacy_component="payment-gateway-v1",
            target_framework="Node.js Express",
            estimated_effort_days=12
        )
        service4 = create_service(store, service4_data)
        
        # Seed deployments
        deployment1_data = DeploymentRequest(
            service_id=service1["id"],
            environment="prod",
            version="v2.1.0",
            status="success",
            deployment_notes="Successful migration to new auth service",
            rollout_percentage=100
        )
        create_deployment(store, deployment1_data)
        
        deployment2_data = DeploymentRequest(
            service_id=service1["id"],
            environment="staging",
            version="v2.2.0-beta",
            status="in_progress",
            deployment_notes="Testing new features for next release",
            rollout_percentage=50
        )
        create_deployment(store, deployment2_data)
        
        deployment3_data = DeploymentRequest(
            service_id=service2["id"],
            environment="dev",
            version="v3.0.0-alpha",
            status="failed",
            deployment_notes="Failed due to database connection issues",
            rollout_percentage=25
        )
        create_deployment(store, deployment3_data)
        
        deployment4_data = DeploymentRequest(
            service_id=service4["id"],
            environment="prod",
            version="v1.5.2",
            status="success",
            deployment_notes="Payment gateway migration completed successfully",
            rollout_percentage=100
        )
        create_deployment(store, deployment4_data)
        
        deployment5_data = DeploymentRequest(
            service_id=service2["id"],
            environment="staging",
            version="v3.0.0-rc1",
            status="pending",
            deployment_notes="Ready for staging deployment after dev fixes",
            rollout_percentage=100
        )
        create_deployment(store, deployment5_data)