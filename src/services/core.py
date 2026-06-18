import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    FeatureFlagCreate, FeatureFlagUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
    SharedComponentCreate, SharedComponentUpdate,
    TasksByStatus, TasksByPriority, ComponentsByCategory, DashboardStats
)
from src.database import get_store

_FEATURE_FLAGS = "feature_flags"
_MIGRATION_TASKS = "migration_tasks"
_SHARED_COMPONENTS = "shared_components"


def _is_valid_key(key: str) -> bool:
    """Check if key is URL-safe (alphanumeric, underscores, hyphens only)."""
    return bool(re.match(r'^[a-zA-Z0-9_-]+$', key))


def _key_exists(store: dict[str, Any], key: str) -> bool:
    """Check if a feature flag key already exists."""
    for flag in store[_FEATURE_FLAGS].values():
        if flag["key"] == key:
            return True
    return False


def _name_exists(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if a shared component name already exists."""
    for comp in store[_SHARED_COMPONENTS].values():
        if comp["name"] == name and comp["id"] != exclude_id:
            return True
    return False


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate next task number in MIG-NNN format."""
    if not store[_MIGRATION_TASKS]:
        return "MIG-001"
    
    max_num = 0
    for task in store[_MIGRATION_TASKS].values():
        task_num = task.get("task_number", "MIG-000")
        try:
            num = int(task_num.split("-")[1])
            max_num = max(max_num, num)
        except (IndexError, ValueError):
            pass
    
    return f"MIG-{max_num + 1:03d}"


# Feature Flag Functions
def create_feature_flag(store: dict[str, Any], data: FeatureFlagCreate) -> Optional[dict]:
    if _key_exists(store, data.key):
        return None
    
    if not _is_valid_key(data.key):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_FEATURE_FLAGS][record_id] = record
    return record


def get_feature_flag(store: dict[str, Any], flag_id: str) -> Optional[dict]:
    return store[_FEATURE_FLAGS].get(flag_id)


def list_feature_flags(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    framework: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_FEATURE_FLAGS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if framework:
        items = [i for i in items if i.get("target_framework") == framework]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_feature_flag(store: dict[str, Any], flag_id: str, data: FeatureFlagUpdate) -> Optional[dict]:
    record = store[_FEATURE_FLAGS].get(flag_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_feature_flag(store: dict[str, Any], flag_id: str) -> bool:
    if flag_id not in store[_FEATURE_FLAGS]:
        return False
    del store[_FEATURE_FLAGS][flag_id]
    return True


def toggle_feature_flag(store: dict[str, Any], flag_id: str) -> Optional[dict]:
    record = store[_FEATURE_FLAGS].get(flag_id)
    if not record:
        return None
    
    record["status"] = "disabled" if record["status"] == "enabled" else "enabled"
    record["updated_at"] = datetime.utcnow()
    return record


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[_MIGRATION_TASKS].get(task_id)


def list_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    component_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Shared Component Functions
def create_shared_component(store: dict[str, Any], data: SharedComponentCreate) -> Optional[dict]:
    if _name_exists(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_SHARED_COMPONENTS][record_id] = record
    return record


def get_shared_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_SHARED_COMPONENTS].get(component_id)


def list_shared_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SHARED_COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_shared_component(store: dict[str, Any], component_id: str, data: SharedComponentUpdate) -> Optional[dict]:
    record = store[_SHARED_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and _name_exists(store, update_data["name"], exclude_id=component_id):
        return None
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_shared_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_SHARED_COMPONENTS]:
        return False
    del store[_SHARED_COMPONENTS][component_id]
    return True


# Dashboard Stats Function
def get_dashboard_stats(store: dict[str, Any]) -> DashboardStats:
    tasks = list(store[_MIGRATION_TASKS].values())
    flags = list(store[_FEATURE_FLAGS].values())
    components = list(store[_SHARED_COMPONENTS].values())
    
    tasks_by_status = {"pending": 0, "in_progress": 0, "completed": 0, "blocked": 0}
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    tasks_by_priority = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    for task in tasks:
        priority = task.get("priority")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    enabled_flags = sum(1 for flag in flags if flag.get("status") == "enabled")
    
    components_by_category = {"api_client": 0, "utility": 0, "type_definition": 0, "business_logic": 0}
    for comp in components:
        category = comp.get("category")
        if category in components_by_category:
            components_by_category[category] += 1
    
    return DashboardStats(
        total_tasks=len(tasks),
        tasks_by_status=TasksByStatus(**tasks_by_status),
        tasks_by_priority=TasksByPriority(**tasks_by_priority),
        total_feature_flags=len(flags),
        enabled_flags=enabled_flags,
        total_shared_components=len(components),
        components_by_category=ComponentsByCategory(**components_by_category)
    )


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_FEATURE_FLAGS]:
        return
    
    # Seed Feature Flags
    feature_flags_data = [
        FeatureFlagCreate(
            name="Dashboard Angular Migration",
            key="dashboard_angular",
            description="Toggle between React and Angular dashboard implementation",
            status="enabled",
            target_framework="angular",
            rollout_percentage=50
        ),
        FeatureFlagCreate(
            name="User Profile Component",
            key="user_profile_ng",
            description="Angular user profile component flag",
            status="disabled",
            target_framework="angular",
            rollout_percentage=0
        ),
        FeatureFlagCreate(
            name="Navigation Bar Migration",
            key="navbar_migration",
            description="Navigation bar shared between frameworks",
            status="enabled",
            target_framework="both",
            rollout_percentage=100
        ),
        FeatureFlagCreate(
            name="Settings Page Angular",
            key="settings_angular",
            description="Settings page Angular implementation",
            status="disabled",
            target_framework="angular",
            rollout_percentage=25
        ),
    ]
    
    for flag_data in feature_flags_data:
        create_feature_flag(store, flag_data)
    
    # Seed Migration Tasks
    migration_tasks_data = [
        MigrationTaskCreate(
            name="Migrate Dashboard Component",
            description="Convert React dashboard to Angular with Material UI components",
            component_type="page",
            source_path="src/pages/Dashboard.tsx",
            target_path="src/app/pages/dashboard/dashboard.component.ts",
            status="in_progress",
            priority="high",
            estimated_hours=40.0,
            due_date=date.today() + timedelta(days=14),
            notes="Requires Angular Material setup first"
        ),
        MigrationTaskCreate(
            name="Create Shared API Client",
            description="Build framework-agnostic HTTP client wrapper",
            component_type="service",
            source_path="src/services/api.ts",
            target_path="libs/shared/api-client/src/index.ts",
            status="completed",
            priority="critical",
            estimated_hours=16.0,
            notes="Using axios with adapters for both frameworks"
        ),
        MigrationTaskCreate(
            name="Migrate User Profile Widget",
            description="Convert user profile sidebar widget to Angular",
            component_type="component",
            source_path="src/components/UserProfile.tsx",
            target_path="src/app/components/user-profile/user-profile.component.ts",
            status="pending",
            priority="medium",
            estimated_hours=8.0,
            due_date=date.today() + timedelta(days=21)
        ),
        MigrationTaskCreate(
            name="Authentication Service Migration",
            description="Migrate auth service with token management",
            component_type="service",
            source_path="src/services/auth.ts",
            target_path="src/app/services/auth.service.ts",
            status="blocked",
            priority="critical",
            estimated_hours=24.0,
            due_date=date.today() + timedelta(days=7),
            notes="Blocked by shared API client completion"
        ),
        MigrationTaskCreate(
            name="Date Formatting Utility",
            description="Create shared date formatting utilities",
            component_type="utility",
            source_path="src/utils/dateFormat.ts",
            target_path="libs/shared/utils/src/date-format.ts",
            status="completed",
            priority="low",
            estimated_hours=4.0
        ),
    ]
    
    for task_data in migration_tasks_data:
        create_migration_task(store, task_data)
    
    # Seed Shared Components
    shared_components_data = [
        SharedComponentCreate(
            name="HTTP API Client",
            description="Framework-agnostic HTTP client with interceptors and retry logic",
            category="api_client",
            package_path="@shared/api-client",
            version="1.2.0",
            dependencies="axios, retry-axios",
            usage_example="import { apiClient } from '@shared/api-client';\napiClient.get('/users');"
        ),
        SharedComponentCreate(
            name="Date Utilities",
            description="Date formatting and manipulation utilities",
            category="utility",
            package_path="@shared/date-utils",
            version="1.0.0",
            dependencies="date-fns",
            usage_example="import { formatDate } from '@shared/date-utils';\nformatDate(new Date(), 'yyyy-MM-dd');"
        ),
        SharedComponentCreate(
            name="User Types",
            description="TypeScript interfaces for user-related entities",
            category="type_definition",
            package_path="@shared/types",
            version="1.1.0",
            usage_example="import type { User, UserRole } from '@shared/types';"
        ),
        SharedComponentCreate(
            name="Validation Rules",
            description="Shared form validation rules and helpers",
            category="business_logic",
            package_path="@shared/validation",
            version="1.0.1",
            dependencies="yup",
            usage_example="import { emailRule, requiredRule } from '@shared/validation';"
        ),
    ]
    
    for comp_data in shared_components_data:
        create_shared_component(store, comp_data)