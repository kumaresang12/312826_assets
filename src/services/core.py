import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import PackageRequest, TestFileRequest
from src.database import get_store

_PACKAGES_COLLECTION = "packages"
_TEST_FILES_COLLECTION = "test_files"
_MIGRATIONS_COLLECTION = "migrations"

def _detect_framework(path: str, filename: str) -> str:
    """Auto-detect test framework from file path and name."""
    if filename.endswith('.spec.js') or filename.endswith('.spec.ts'):
        return 'playwright'
    if '__tests__' in path and filename.endswith('.test.ts'):
        return 'jest'
    return 'vitest'

def _calculate_success_rate(test_file_count: int, migrated_count: int) -> Optional[float]:
    """Calculate success rate as percentage."""
    if test_file_count == 0:
        return None
    return round((migrated_count / test_file_count) * 100, 2)

def _update_package_counts(store: dict[str, Any], package_id: str) -> None:
    """Update test file counts for a package."""
    package = store[_PACKAGES_COLLECTION].get(package_id)
    if not package:
        return
    
    test_files = [tf for tf in store[_TEST_FILES_COLLECTION].values() 
                  if tf.get('package_id') == package_id]
    
    package['test_file_count'] = len(test_files)
    package['migrated_count'] = len([tf for tf in test_files if tf.get('status') == 'ts'])
    package['success_rate'] = _calculate_success_rate(package['test_file_count'], package['migrated_count'])
    package['updated_at'] = datetime.utcnow()

# Package CRUD operations
def create_package(store: dict[str, Any], data: PackageRequest) -> dict:
    # Check name uniqueness
    for pkg in store[_PACKAGES_COLLECTION].values():
        if pkg.get('name') == data.name:
            raise ValueError("Package name must be unique")
    
    # Check path uniqueness
    for pkg in store[_PACKAGES_COLLECTION].values():
        if pkg.get('path') == data.path:
            raise ValueError("Package path must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-detect framework if not provided
    framework = data.framework
    if not framework:
        framework = _detect_framework(data.path, "")
    
    record = {
        "id": record_id,
        "name": data.name,
        "path": data.path,
        "description": data.description,
        "framework": framework,
        "priority": data.priority,
        "status": "pending",
        "test_file_count": 0,
        "migrated_count": 0,
        "success_rate": None,
        "last_migration": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PACKAGES_COLLECTION][record_id] = record
    return record

def get_package(store: dict[str, Any], package_id: str) -> Optional[dict]:
    package = store[_PACKAGES_COLLECTION].get(package_id)
    if package:
        # Recalculate counts in case test files changed
        _update_package_counts(store, package_id)
    return package

def get_packages(store: dict[str, Any], status: str = None, search: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PACKAGES_COLLECTION].values())
    
    # Update counts for all packages
    for item in items:
        _update_package_counts(store, item['id'])
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Search in name and path
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get('name', '')).lower() or
                search_lower in str(i.get('path', '')).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get('name', ''))
    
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

def update_package(store: dict[str, Any], package_id: str, data: PackageRequest) -> Optional[dict]:
    record = store[_PACKAGES_COLLECTION].get(package_id)
    if not record:
        return None
    
    # Check name uniqueness (excluding current record)
    for pkg_id, pkg in store[_PACKAGES_COLLECTION].items():
        if pkg_id != package_id and pkg.get('name') == data.name:
            raise ValueError("Package name must be unique")
    
    # Check path uniqueness (excluding current record)
    for pkg_id, pkg in store[_PACKAGES_COLLECTION].items():
        if pkg_id != package_id and pkg.get('path') == data.path:
            raise ValueError("Package path must be unique")
    
    record['name'] = data.name
    record['path'] = data.path
    record['description'] = data.description
    record['framework'] = data.framework or record.get('framework')
    record['priority'] = data.priority
    record['updated_at'] = datetime.utcnow()
    
    return record

def delete_package(store: dict[str, Any], package_id: str) -> bool:
    if package_id not in store[_PACKAGES_COLLECTION]:
        return False
    
    # Cascade delete test files
    test_files_to_delete = [tf_id for tf_id, tf in store[_TEST_FILES_COLLECTION].items()
                           if tf.get('package_id') == package_id]
    for tf_id in test_files_to_delete:
        del store[_TEST_FILES_COLLECTION][tf_id]
    
    # Cascade delete migrations
    migrations_to_delete = [m_id for m_id, m in store[_MIGRATIONS_COLLECTION].items()
                           if m.get('package_id') == package_id]
    for m_id in migrations_to_delete:
        del store[_MIGRATIONS_COLLECTION][m_id]
    
    del store[_PACKAGES_COLLECTION][package_id]
    return True

# Test File CRUD operations
def create_test_file(store: dict[str, Any], package_id: str, filename: str, 
                     filepath: str, framework: str = None) -> dict:
    # Verify package exists
    if package_id not in store[_PACKAGES_COLLECTION]:
        raise ValueError("Package not found")
    
    # Check filepath uniqueness
    for tf in store[_TEST_FILES_COLLECTION].values():
        if tf.get('filepath') == filepath:
            raise ValueError("File path must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-detect framework if not provided
    if not framework:
        framework = _detect_framework(filepath, filename)
    
    record = {
        "id": record_id,
        "package_id": package_id,
        "filename": filename,
        "filepath": filepath,
        "status": "js",
        "framework": framework,
        "line_count": None,
        "migration_errors": None,
        "migrated_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_FILES_COLLECTION][record_id] = record
    
    # Update package counts
    _update_package_counts(store, package_id)
    
    return record

def get_test_file(store: dict[str, Any], test_file_id: str) -> Optional[dict]:
    test_file = store[_TEST_FILES_COLLECTION].get(test_file_id)
    if test_file:
        # Add package name
        package = store[_PACKAGES_COLLECTION].get(test_file['package_id'])
        if package:
            test_file['package_name'] = package['name']
    return test_file

def get_test_files(store: dict[str, Any], package_id: str = None, status: str = None,
                   framework: str = None, search: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TEST_FILES_COLLECTION].values())
    
    # Add package names
    for item in items:
        package = store[_PACKAGES_COLLECTION].get(item['package_id'])
        if package:
            item['package_name'] = package['name']
    
    # Filter by package_id
    if package_id:
        items = [i for i in items if i.get('package_id') == package_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Filter by framework
    if framework:
        items = [i for i in items if i.get('framework') == framework]
    
    # Search in filename and filepath
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get('filename', '')).lower() or
                search_lower in str(i.get('filepath', '')).lower()]
    
    # Sort by filename
    items.sort(key=lambda i: i.get('filename', ''))
    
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

def update_test_file(store: dict[str, Any], test_file_id: str, data: TestFileRequest) -> Optional[dict]:
    record = store[_TEST_FILES_COLLECTION].get(test_file_id)
    if not record:
        return None
    
    old_status = record.get('status')
    
    # Update fields if provided
    if data.status is not None:
        record['status'] = data.status
        # Set migrated_at when status changes to 'ts'
        if data.status == 'ts' and old_status != 'ts':
            record['migrated_at'] = datetime.utcnow()
            record['migration_errors'] = None  # Clear errors on success
    
    if data.migration_errors is not None:
        record['migration_errors'] = data.migration_errors
    
    record['updated_at'] = datetime.utcnow()
    
    # Update package counts if status changed
    if data.status is not None and data.status != old_status:
        _update_package_counts(store, record['package_id'])
    
    return record

# Migration CRUD operations
def start_migration(store: dict[str, Any], package_id: str) -> Optional[dict]:
    package = store[_PACKAGES_COLLECTION].get(package_id)
    if not package:
        return None
    
    # Check if already in progress
    if package.get('status') == 'in_progress':
        raise ValueError("Migration already in progress")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Count test files for this package
    test_files = [tf for tf in store[_TEST_FILES_COLLECTION].values() 
                  if tf.get('package_id') == package_id]
    files_total = len(test_files)
    
    record = {
        "id": record_id,
        "package_id": package_id,
        "status": "running",
        "files_total": files_total,
        "files_completed": 0,
        "files_failed": 0,
        "progress_percent": 0.0,
        "error_message": None,
        "started_at": now,
        "completed_at": None,
        "created_at": now,
    }
    store[_MIGRATIONS_COLLECTION][record_id] = record
    
    # Update package status
    package['status'] = 'in_progress'
    package['last_migration'] = now
    package['updated_at'] = now
    
    # Add package name to response
    record['package_name'] = package['name']
    
    return record

def get_migration(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    migration = store[_MIGRATIONS_COLLECTION].get(migration_id)
    if migration:
        # Add package name
        package = store[_PACKAGES_COLLECTION].get(migration['package_id'])
        if package:
            migration['package_name'] = package['name']
    return migration

def get_migrations(store: dict[str, Any], package_id: str = None, status: str = None,
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_MIGRATIONS_COLLECTION].values())
    
    # Add package names
    for item in items:
        package = store[_PACKAGES_COLLECTION].get(item['package_id'])
        if package:
            item['package_name'] = package['name']
    
    # Filter by package_id
    if package_id:
        items = [i for i in items if i.get('package_id') == package_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
    # Sort by started_at descending
    items.sort(key=lambda i: i.get('started_at', datetime.min), reverse=True)
    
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

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    packages = list(store[_PACKAGES_COLLECTION].values())
    test_files = list(store[_TEST_FILES_COLLECTION].values())
    
    # Update all package counts first
    for pkg in packages:
        _update_package_counts(store, pkg['id'])
    
    total_packages = len(packages)
    completed_packages = len([p for p in packages if p.get('status') == 'completed'])
    total_test_files = len(test_files)
    migrated_files = len([tf for tf in test_files if tf.get('status') == 'ts'])
    
    # Calculate overall success rate
    success_rate = 0.0
    if total_test_files > 0:
        success_rate = round((migrated_files / total_test_files) * 100, 2)
    
    # Count by status
    by_status = {}
    for pkg in packages:
        status = pkg.get('status', 'pending')
        by_status[status] = by_status.get(status, 0) + 1
    
    return {
        "total_packages": total_packages,
        "completed_packages": completed_packages,
        "total_test_files": total_test_files,
        "migrated_files": migrated_files,
        "success_rate": success_rate,
        "by_status": by_status
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PACKAGES_COLLECTION]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample packages
    packages = [
        {
            "name": "auth-service",
            "path": "packages/auth-service",
            "description": "Authentication and authorization service",
            "framework": "playwright",
            "priority": "high"
        },
        {
            "name": "payment-gateway",
            "path": "packages/payment-gateway",
            "description": "Payment processing gateway",
            "framework": "jest",
            "priority": "medium"
        },
        {
            "name": "user-management",
            "path": "packages/user-management",
            "description": "User profile and management system",
            "framework": "vitest",
            "priority": "medium"
        },
        {
            "name": "notification-service",
            "path": "packages/notification-service",
            "description": "Email and push notification service",
            "framework": "playwright",
            "priority": "low"
        }
    ]
    
    package_ids = []
    for pkg_data in packages:
        pkg_id = str(uuid.uuid4())
        package_ids.append(pkg_id)
        
        package = {
            "id": pkg_id,
            "name": pkg_data["name"],
            "path": pkg_data["path"],
            "description": pkg_data["description"],
            "framework": pkg_data["framework"],
            "priority": pkg_data["priority"],
            "status": "pending",
            "test_file_count": 0,
            "migrated_count": 0,
            "success_rate": None,
            "last_migration": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_PACKAGES_COLLECTION][pkg_id] = package
    
    # Create sample test files
    test_files = [
        {
            "package_id": package_ids[0],
            "filename": "auth.spec.js",
            "filepath": "packages/auth-service/tests/auth.spec.js",
            "framework": "playwright",
            "status": "js",
            "line_count": 150
        },
        {
            "package_id": package_ids[0],
            "filename": "login.spec.ts",
            "filepath": "packages/auth-service/tests/login.spec.ts",
            "framework": "playwright",
            "status": "ts",
            "line_count": 120
        },
        {
            "package_id": package_ids[1],
            "filename": "payment.test.js",
            "filepath": "packages/payment-gateway/__tests__/payment.test.js",
            "framework": "jest",
            "status": "migrating",
            "line_count": 200
        },
        {
            "package_id": package_ids[2],
            "filename": "user.test.js",
            "filepath": "packages/user-management/tests/user.test.js",
            "framework": "vitest",
            "status": "failed",
            "line_count": 80,
            "migration_errors": "TypeScript compilation error: Cannot find module '@types/node'"
        },
        {
            "package_id": package_ids[3],
            "filename": "email.spec.js",
            "filepath": "packages/notification-service/tests/email.spec.js",
            "framework": "playwright",
            "status": "js",
            "line_count": 95
        }
    ]
    
    for tf_data in test_files:
        tf_id = str(uuid.uuid4())
        migrated_at = now - timedelta(days=2) if tf_data["status"] == "ts" else None
        
        test_file = {
            "id": tf_id,
            "package_id": tf_data["package_id"],
            "filename": tf_data["filename"],
            "filepath": tf_data["filepath"],
            "status": tf_data["status"],
            "framework": tf_data["framework"],
            "line_count": tf_data["line_count"],
            "migration_errors": tf_data.get("migration_errors"),
            "migrated_at": migrated_at,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        }
        store[_TEST_FILES_COLLECTION][tf_id] = test_file
    
    # Create sample migrations
    migration_id = str(uuid.uuid4())
    migration = {
        "id": migration_id,
        "package_id": package_ids[0],
        "status": "completed",
        "files_total": 2,
        "files_completed": 2,
        "files_failed": 0,
        "progress_percent": 100.0,
        "error_message": None,
        "started_at": now - timedelta(days=3),
        "completed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=3),
    }
    store[_MIGRATIONS_COLLECTION][migration_id] = migration
    
    # Update package counts
    for pkg_id in package_ids:
        _update_package_counts(store, pkg_id)
    
    # Update first package status to completed
    store[_PACKAGES_COLLECTION][package_ids[0]]['status'] = 'completed'
    store[_PACKAGES_COLLECTION][package_ids[0]]['last_migration'] = now - timedelta(days=2)