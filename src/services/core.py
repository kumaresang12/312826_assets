"""Core business logic with in-memory store operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    EntityCreate, EntityUpdate,
    TestComparisonCreate, TestComparisonUpdate
)
from src.database import get_store

PROJECTS_COLLECTION = "projects"
ENTITIES_COLLECTION = "entities"
TEST_COMPARISONS_COLLECTION = "test_comparisons"


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    """Create a new migration project."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a project by ID with computed fields."""
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of projects with filtering."""
    items = list(store[PROJECTS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "progress_percentage":
        items.sort(key=lambda i: i.get("progress_percentage", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_project(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    """Update a project."""
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    # Prevent updating immutable fields
    update_data.pop("name", None) if "name" not in data.model_dump(exclude_unset=True) else None

    for field, value in update_data.items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Auto-calculate progress if not provided
    if "progress_percentage" not in update_data:
        record["progress_percentage"] = _calculate_project_progress(store, project_id)

    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade to entities and test comparisons."""
    if project_id not in store[PROJECTS_COLLECTION]:
        return False

    # Cascade delete entities
    entity_ids_to_delete = [
        eid for eid, entity in store[ENTITIES_COLLECTION].items()
        if entity.get("project_id") == project_id
    ]
    for entity_id in entity_ids_to_delete:
        delete_entity(store, entity_id)

    del store[PROJECTS_COLLECTION][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to a project."""
    project_id = project["id"]

    # Count entities
    entity_count = sum(
        1 for e in store[ENTITIES_COLLECTION].values()
        if e.get("project_id") == project_id
    )

    # Calculate test pass rate
    test_pass_rate = _calculate_project_test_pass_rate(store, project_id)

    return {
        **project,
        "entity_count": entity_count,
        "test_pass_rate": test_pass_rate
    }


def _calculate_project_progress(store: dict[str, Any], project_id: str) -> int:
    """Calculate progress percentage based on verified entities."""
    entities = [
        e for e in store[ENTITIES_COLLECTION].values()
        if e.get("project_id") == project_id
    ]
    if not entities:
        return 0

    verified = sum(1 for e in entities if e.get("migration_status") == "verified")
    return int((verified / len(entities)) * 100)


def _calculate_project_test_pass_rate(store: dict[str, Any], project_id: str) -> Optional[float]:
    """Calculate test pass rate for all entities in a project."""
    entity_ids = {
        e["id"] for e in store[ENTITIES_COLLECTION].values()
        if e.get("project_id") == project_id
    }

    tests = [
        t for t in store[TEST_COMPARISONS_COLLECTION].values()
        if t.get("entity_id") in entity_ids
    ]

    if not tests:
        return None

    passed = sum(1 for t in tests if t.get("test_result") == "passed")
    return round((passed / len(tests)) * 100, 2)


# Entity Functions
def create_entity(store: dict[str, Any], data: EntityCreate) -> dict:
    """Create a new entity mapping."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ENTITIES_COLLECTION][record_id] = record
    return _enrich_entity(store, record)


def get_entity(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    """Get an entity by ID with computed fields."""
    record = store[ENTITIES_COLLECTION].get(entity_id)
    if not record:
        return None
    return _enrich_entity(store, record)


def get_entities(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    migration_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of entities with filtering."""
    items = list(store[ENTITIES_COLLECTION].values())

    # Filter by project
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Search by cpp_class_name
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("cpp_class_name", "")).lower()
            or search_lower in str(i.get("laravel_model_name", "")).lower()
        ]

    # Filter by migration status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "cpp_class_name":
        items.sort(key=lambda i: str(i.get("cpp_class_name", "")).lower(), reverse=reverse)
    elif sort_by == "laravel_model_name":
        items.sort(key=lambda i: str(i.get("laravel_model_name", "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_entity(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_entity(store: dict[str, Any], entity_id: str, data: EntityUpdate) -> Optional[dict]:
    """Update an entity."""
    record = store[ENTITIES_COLLECTION].get(entity_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_entity(store, record)


def delete_entity(store: dict[str, Any], entity_id: str) -> bool:
    """Delete an entity and cascade to test comparisons."""
    if entity_id not in store[ENTITIES_COLLECTION]:
        return False

    # Cascade delete test comparisons
    comparison_ids_to_delete = [
        cid for cid, comp in store[TEST_COMPARISONS_COLLECTION].items()
        if comp.get("entity_id") == entity_id
    ]
    for comparison_id in comparison_ids_to_delete:
        del store[TEST_COMPARISONS_COLLECTION][comparison_id]

    del store[ENTITIES_COLLECTION][entity_id]
    return True


def _enrich_entity(store: dict[str, Any], entity: dict) -> dict:
    """Add computed fields to an entity."""
    entity_id = entity["id"]
    project_id = entity.get("project_id")

    # Get project name
    project = store[PROJECTS_COLLECTION].get(project_id, {})
    project_name = project.get("name", "")

    # Count tests
    test_count = sum(
        1 for t in store[TEST_COMPARISONS_COLLECTION].values()
        if t.get("entity_id") == entity_id
    )

    return {
        **entity,
        "project_name": project_name,
        "test_count": test_count
    }


# Test Comparison Functions
def create_test_comparison(store: dict[str, Any], data: TestComparisonCreate) -> dict:
    """Create a new test comparison."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        **data.model_dump(),
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_COMPARISONS_COLLECTION][record_id] = record
    return _enrich_test_comparison(store, record)


def get_test_comparison(store: dict[str, Any], comparison_id: str) -> Optional[dict]:
    """Get a test comparison by ID with computed fields."""
    record = store[TEST_COMPARISONS_COLLECTION].get(comparison_id)
    if not record:
        return None
    return _enrich_test_comparison(store, record)


def get_test_comparisons(
    store: dict[str, Any],
    entity_id: Optional[str] = None,
    project_id: Optional[str] = None,
    test_result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get paginated list of test comparisons with filtering."""
    items = list(store[TEST_COMPARISONS_COLLECTION].values())

    # Filter by entity
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]

    # Filter by project (through entity)
    if project_id:
        entity_ids_in_project = {
            e["id"] for e in store[ENTITIES_COLLECTION].values()
            if e.get("project_id") == project_id
        }
        items = [i for i in items if i.get("entity_id") in entity_ids_in_project]

    # Filter by test result
    if test_result:
        items = [i for i in items if i.get("test_result") == test_result]

    # Sort
    reverse = (order == "desc")
    if sort_by == "test_name":
        items.sort(key=lambda i: str(i.get("test_name", "")).lower(), reverse=reverse)
    elif sort_by == "test_result":
        items.sort(key=lambda i: str(i.get("test_result", "")).lower(), reverse=reverse)
    else:  # executed_at
        items.sort(key=lambda i: i.get("executed_at") or datetime.min, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_test_comparison(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_comparison(store: dict[str, Any], comparison_id: str, data: TestComparisonUpdate) -> Optional[dict]:
    """Update a test comparison."""
    record = store[TEST_COMPARISONS_COLLECTION].get(comparison_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_test_comparison(store, record)


def delete_test_comparison(store: dict[str, Any], comparison_id: str) -> bool:
    """Delete a test comparison."""
    if comparison_id not in store[TEST_COMPARISONS_COLLECTION]:
        return False
    del store[TEST_COMPARISONS_COLLECTION][comparison_id]
    return True


def run_test_comparison(store: dict[str, Any], comparison_id: str) -> Optional[dict]:
    """Execute a test comparison and update results."""
    record = store[TEST_COMPARISONS_COLLECTION].get(comparison_id)
    if not record:
        return None

    cpp_output = record.get("cpp_output", "")
    laravel_output = record.get("laravel_output", "")

    if cpp_output == laravel_output:
        record["test_result"] = "passed"
        record["difference_details"] = None
    else:
        record["test_result"] = "failed"
        record["difference_details"] = _generate_diff(cpp_output, laravel_output)

    record["executed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()

    return _enrich_test_comparison(store, record)


def _generate_diff(cpp_output: str, laravel_output: str) -> str:
    """Generate a simple character-level diff summary."""
    cpp_lines = cpp_output.split('\n')
    laravel_lines = laravel_output.split('\n')

    differences = []
    max_lines = max(len(cpp_lines), len(laravel_lines))

    for i in range(min(max_lines, 10)):  # Limit to first 10 lines
        cpp_line = cpp_lines[i] if i < len(cpp_lines) else "<missing>"
        laravel_line = laravel_lines[i] if i < len(laravel_lines) else "<missing>"

        if cpp_line != laravel_line:
            differences.append(f"Line {i + 1}:\n  C++: {cpp_line[:100]}\n  Laravel: {laravel_line[:100]}")

    if len(cpp_lines) != len(laravel_lines):
        differences.append(f"Line count differs: C++ has {len(cpp_lines)} lines, Laravel has {len(laravel_lines)} lines")

    return "\n".join(differences) if differences else "Outputs differ but no specific differences captured"


def _enrich_test_comparison(store: dict[str, Any], comparison: dict) -> dict:
    """Add computed fields to a test comparison."""
    entity_id = comparison.get("entity_id")
    entity = store[ENTITIES_COLLECTION].get(entity_id, {})
    entity_name = entity.get("cpp_class_name", "")
    project_id = entity.get("project_id", "")

    return {
        **comparison,
        "entity_name": entity_name,
        "project_id": project_id
    }


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    projects = list(store[PROJECTS_COLLECTION].values())
    entities = list(store[ENTITIES_COLLECTION].values())
    tests = list(store[TEST_COMPARISONS_COLLECTION].values())

    total_projects = len(projects)
    projects_in_progress = sum(1 for p in projects if p.get("status") == "in_progress")
    projects_completed = sum(1 for p in projects if p.get("status") == "completed")

    total_entities = len(entities)
    entities_verified = sum(1 for e in entities if e.get("migration_status") == "verified")

    total_tests = len(tests)
    tests_passed = sum(1 for t in tests if t.get("test_result") == "passed")
    tests_failed = sum(1 for t in tests if t.get("test_result") == "failed")

    overall_pass_rate = None
    if total_tests > 0:
        overall_pass_rate = round((tests_passed / total_tests) * 100, 2)

    return {
        "total_projects": total_projects,
        "projects_in_progress": projects_in_progress,
        "projects_completed": projects_completed,
        "total_entities": total_entities,
        "entities_verified": entities_verified,
        "total_tests": total_tests,
        "tests_passed": tests_passed,
        "tests_failed": tests_failed,
        "overall_pass_rate": overall_pass_rate
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[PROJECTS_COLLECTION]:
        return  # Already seeded

    # Create sample projects
    from src.schemas import ProjectCreate, EntityCreate, TestComparisonCreate

    project1_data = ProjectCreate(
        name="E-Commerce Platform Migration",
        description="Migration of legacy C++ e-commerce backend to Laravel",
        cpp_source_path="/legacy/ecommerce/src",
        laravel_target_path="/app/ecommerce",
        status="in_progress"
    )
    project1 = create_project(store, project1_data)

    project2_data = ProjectCreate(
        name="Inventory Management System",
        description="Complete rewrite of inventory tracking system",
        cpp_source_path="/legacy/inventory",
        laravel_target_path="/app/inventory",
        status="planning"
    )
    project2 = create_project(store, project2_data)

    project3_data = ProjectCreate(
        name="Customer Portal Backend",
        description="Customer-facing portal API migration",
        cpp_source_path="/legacy/portal",
        laravel_target_path="/app/portal",
        status="testing"
    )
    project3 = create_project(store, project3_data)

    # Create sample entities for project 1
    entity1_data = EntityCreate(
        project_id=project1["id"],
        cpp_class_name="CProduct",
        laravel_model_name="Product",
        table_name="products",
        cpp_code_snippet="class CProduct { int id; string name; double price; };",
        laravel_code_snippet="class Product extends Model { protected $fillable = ['name', 'price']; }",
        migration_status="migrated",
        notes="Core product model - migration complete"
    )
    entity1 = create_entity(store, entity1_data)

    entity2_data = EntityCreate(
        project_id=project1["id"],
        cpp_class_name="COrder",
        laravel_model_name="Order",
        table_name="orders",
        cpp_code_snippet="class COrder { int id; int customer_id; vector<COrderItem> items; };",
        laravel_code_snippet="class Order extends Model { public function items() { return $this->hasMany(OrderItem::class); } }",
        migration_status="verified",
        notes="Order model with relationships verified"
    )
    entity2 = create_entity(store, entity2_data)

    entity3_data = EntityCreate(
        project_id=project1["id"],
        cpp_class_name="CCustomer",
        laravel_model_name="Customer",
        table_name="customers",
        migration_status="in_progress",
        notes="Currently working on customer authentication"
    )
    entity3 = create_entity(store, entity3_data)

    entity4_data = EntityCreate(
        project_id=project2["id"],
        cpp_class_name="CInventoryItem",
        laravel_model_name="InventoryItem",
        table_name="inventory_items",
        migration_status="pending"
    )
    entity4 = create_entity(store, entity4_data)

    # Create sample test comparisons
    test1_data = TestComparisonCreate(
        entity_id=entity1["id"],
        test_name="Product Creation Test",
        test_description="Verify product creation with all fields",
        cpp_output='{"id":1,"name":"Widget","price":29.99}',
        laravel_output='{"id":1,"name":"Widget","price":29.99}',
        test_result="passed"
    )
    test1 = create_test_comparison(store, test1_data)
    store[TEST_COMPARISONS_COLLECTION][test1["id"]]["executed_at"] = datetime.utcnow()

    test2_data = TestComparisonCreate(
        entity_id=entity1["id"],
        test_name="Product Update Test",
        test_description="Verify product update functionality",
        cpp_output='{"id":1,"name":"Updated Widget","price":34.99}',
        laravel_output='{"id":1,"name":"Updated Widget","price":34.99}',
        test_result="passed"
    )
    test2 = create_test_comparison(store, test2_data)
    store[TEST_COMPARISONS_COLLECTION][test2["id"]]["executed_at"] = datetime.utcnow()

    test3_data = TestComparisonCreate(
        entity_id=entity2["id"],
        test_name="Order Total Calculation",
        test_description="Verify order total calculation matches",
        cpp_output='{"order_id":1,"total":129.97,"item_count":3}',
        laravel_output='{"order_id":1,"total":129.98,"item_count":3}',
        test_result="failed",
        difference_details="Rounding difference in total calculation"
    )
    test3 = create_test_comparison(store, test3_data)
    store[TEST_COMPARISONS_COLLECTION][test3["id"]]["executed_at"] = datetime.utcnow()

    test4_data = TestComparisonCreate(
        entity_id=entity2["id"],
        test_name="Order Status Transition",
        test_description="Verify order status changes correctly",
        cpp_output='{"status":"shipped","updated_at":"2024-01-15T10:30:00Z"}',
        laravel_output='{"status":"shipped","updated_at":"2024-01-15T10:30:00Z"}',
        test_result="pending"
    )
    create_test_comparison(store, test4_data)

    # Update project progress
    store[PROJECTS_COLLECTION][project1["id"]]["progress_percentage"] = _calculate_project_progress(store, project1["id"])
    store[PROJECTS_COLLECTION][project3["id"]]["progress_percentage"] = 75