"""Core business logic with in-memory CRUD operations."""
import uuid
import random
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    SubsystemCreate, SubsystemUpdate,
    TestSuiteCreate, TestSuiteUpdate,
    BuildConfigCreate, BuildConfigUpdate,
)
from src.database import get_store

SUBSYSTEMS = "subsystems"
TEST_SUITES = "test_suites"
BUILD_CONFIGS = "build_configs"


# Subsystem Functions
def create_subsystem(store: dict[str, Any], data: SubsystemCreate) -> Optional[dict]:
    """Create a new subsystem."""
    # Check unique name (case-insensitive)
    for existing in store[SUBSYSTEMS].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[SUBSYSTEMS][record_id] = record
    return record


def get_subsystem(store: dict[str, Any], subsystem_id: str) -> Optional[dict]:
    """Get a subsystem by ID."""
    return store[SUBSYSTEMS].get(subsystem_id)


def get_subsystems(
    store: dict[str, Any],
    search: Optional[str] = None,
    layer: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List subsystems with filtering, sorting, and pagination."""
    items = list(store[SUBSYSTEMS].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Filter by layer
    if layer:
        items = [i for i in items if i.get("layer") == layer]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "progress_percent":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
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
        "page_size": page_size,
    }


def update_subsystem(
    store: dict[str, Any],
    subsystem_id: str,
    data: SubsystemUpdate,
) -> Optional[Union[dict, str]]:
    """Update a subsystem."""
    record = store[SUBSYSTEMS].get(subsystem_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name (case-insensitive) if name is being updated
    if "name" in update_data:
        for existing_id, existing in store[SUBSYSTEMS].items():
            if existing_id != subsystem_id and existing["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    # Update progress_percent to 100 if status changes to completed
    if update_data.get("status") == "completed":
        update_data["progress_percent"] = 100
    
    # Cap progress_percent at 100
    if "progress_percent" in update_data:
        update_data["progress_percent"] = min(update_data["progress_percent"], 100)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_subsystem(store: dict[str, Any], subsystem_id: str) -> bool:
    """Delete a subsystem and cascade delete related test suites."""
    if subsystem_id not in store[SUBSYSTEMS]:
        return False
    
    # Cascade delete test suites
    test_suites_to_delete = [
        ts_id for ts_id, ts in store[TEST_SUITES].items()
        if ts.get("subsystem_id") == subsystem_id
    ]
    for ts_id in test_suites_to_delete:
        del store[TEST_SUITES][ts_id]
    
    del store[SUBSYSTEMS][subsystem_id]
    return True


# Test Suite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreate) -> Optional[dict]:
    """Create a new test suite."""
    # Verify subsystem exists
    if data.subsystem_id not in store[SUBSYSTEMS]:
        return None
    
    subsystem = store[SUBSYSTEMS][data.subsystem_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "subsystem_name": subsystem["name"],
        "status": "not_run",
        "coverage_percent": 0,
        "tests_passed": 0,
        "tests_failed": 0,
        "tests_skipped": 0,
        "last_run_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_SUITES][record_id] = record
    return record


def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    """Get a test suite by ID with subsystem_name."""
    record = store[TEST_SUITES].get(test_suite_id)
    if record:
        # Refresh subsystem_name
        subsystem = store[SUBSYSTEMS].get(record.get("subsystem_id"))
        if subsystem:
            record["subsystem_name"] = subsystem["name"]
    return record


def get_test_suites(
    store: dict[str, Any],
    subsystem_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "last_run_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test suites with filtering, sorting, and pagination."""
    items = list(store[TEST_SUITES].values())
    
    # Refresh subsystem_name for all items
    for item in items:
        subsystem = store[SUBSYSTEMS].get(item.get("subsystem_id"))
        if subsystem:
            item["subsystem_name"] = subsystem["name"]
    
    # Filter by subsystem_id
    if subsystem_id:
        items = [i for i in items if i.get("subsystem_id") == subsystem_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "coverage_percent":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    elif sort_by == "last_run_at":
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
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
        "page_size": page_size,
    }


def update_test_suite(
    store: dict[str, Any],
    test_suite_id: str,
    data: TestSuiteUpdate,
) -> Optional[dict]:
    """Update a test suite (subsystem_id is immutable)."""
    record = store[TEST_SUITES].get(test_suite_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Refresh subsystem_name
    subsystem = store[SUBSYSTEMS].get(record.get("subsystem_id"))
    if subsystem:
        record["subsystem_name"] = subsystem["name"]
    
    return record


def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    """Delete a test suite."""
    if test_suite_id not in store[TEST_SUITES]:
        return False
    del store[TEST_SUITES][test_suite_id]
    return True


def run_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    """Execute a test suite (simulated)."""
    record = store[TEST_SUITES].get(test_suite_id)
    if not record:
        return None
    
    # Simulate test execution
    now = datetime.utcnow()
    total_tests = random.randint(10, 50)
    tests_failed = random.randint(0, max(1, total_tests // 5))
    tests_skipped = random.randint(0, 3)
    tests_passed = total_tests - tests_failed - tests_skipped
    
    record["tests_passed"] = tests_passed
    record["tests_failed"] = tests_failed
    record["tests_skipped"] = tests_skipped
    record["last_run_at"] = now
    record["updated_at"] = now
    
    # Update status based on results
    if tests_failed == 0:
        record["status"] = "passing"
    else:
        record["status"] = "failing"
    
    # Update coverage (simulated)
    record["coverage_percent"] = random.randint(60, 100)
    
    # Refresh subsystem_name
    subsystem = store[SUBSYSTEMS].get(record.get("subsystem_id"))
    if subsystem:
        record["subsystem_name"] = subsystem["name"]
    
    return record


# Build Config Functions
def create_build_config(store: dict[str, Any], data: BuildConfigCreate) -> Optional[dict]:
    """Create a new build configuration."""
    # Check unique name (case-insensitive)
    for existing in store[BUILD_CONFIGS].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[BUILD_CONFIGS][record_id] = record
    return record


def get_build_config(store: dict[str, Any], build_config_id: str) -> Optional[dict]:
    """Get a build configuration by ID."""
    return store[BUILD_CONFIGS].get(build_config_id)


def get_build_configs(
    store: dict[str, Any],
    compiler: Optional[str] = None,
    cpp_standard: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List build configurations with filtering, sorting, and pagination."""
    items = list(store[BUILD_CONFIGS].values())
    
    # Filter by compiler
    if compiler:
        items = [i for i in items if i.get("compiler") == compiler]
    
    # Filter by cpp_standard
    if cpp_standard:
        items = [i for i in items if i.get("cpp_standard") == cpp_standard]
    
    # Sort
    reverse = order == "desc"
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
    }


def update_build_config(
    store: dict[str, Any],
    build_config_id: str,
    data: BuildConfigUpdate,
) -> Optional[Union[dict, str]]:
    """Update a build configuration."""
    record = store[BUILD_CONFIGS].get(build_config_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name (case-insensitive) if name is being updated
    if "name" in update_data:
        for existing_id, existing in store[BUILD_CONFIGS].items():
            if existing_id != build_config_id and existing["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_build_config(store: dict[str, Any], build_config_id: str) -> bool:
    """Delete a build configuration."""
    if build_config_id not in store[BUILD_CONFIGS]:
        return False
    del store[BUILD_CONFIGS][build_config_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get aggregated dashboard statistics."""
    subsystems = list(store[SUBSYSTEMS].values())
    test_suites = list(store[TEST_SUITES].values())
    build_configs = list(store[BUILD_CONFIGS].values())
    
    total_subsystems = len(subsystems)
    completed_subsystems = sum(1 for s in subsystems if s.get("status") == "completed")
    in_progress_subsystems = sum(1 for s in subsystems if s.get("status") == "in_progress")
    blocked_subsystems = sum(1 for s in subsystems if s.get("status") == "blocked")
    
    # Calculate overall progress
    if total_subsystems > 0:
        overall_progress = sum(s.get("progress_percent", 0) for s in subsystems) / total_subsystems
    else:
        overall_progress = 0.0
    
    total_test_suites = len(test_suites)
    passing_test_suites = sum(1 for t in test_suites if t.get("status") == "passing")
    failing_test_suites = sum(1 for t in test_suites if t.get("status") == "failing")
    
    # Calculate average coverage
    if total_test_suites > 0:
        average_coverage = sum(t.get("coverage_percent", 0) for t in test_suites) / total_test_suites
    else:
        average_coverage = 0.0
    
    active_build_configs = sum(1 for b in build_configs if b.get("is_active", False))
    
    # Calculate layers summary
    layers = ["io", "device", "network"]
    layers_summary = []
    for layer in layers:
        layer_subsystems = [s for s in subsystems if s.get("layer") == layer]
        layer_total = len(layer_subsystems)
        layer_completed = sum(1 for s in layer_subsystems if s.get("status") == "completed")
        if layer_total > 0:
            layer_progress = sum(s.get("progress_percent", 0) for s in layer_subsystems) / layer_total
        else:
            layer_progress = 0.0
        layers_summary.append({
            "layer": layer,
            "total": layer_total,
            "completed": layer_completed,
            "progress_percent": round(layer_progress, 2),
        })
    
    return {
        "total_subsystems": total_subsystems,
        "completed_subsystems": completed_subsystems,
        "in_progress_subsystems": in_progress_subsystems,
        "blocked_subsystems": blocked_subsystems,
        "overall_progress_percent": round(overall_progress, 2),
        "total_test_suites": total_test_suites,
        "passing_test_suites": passing_test_suites,
        "failing_test_suites": failing_test_suites,
        "average_coverage_percent": round(average_coverage, 2),
        "active_build_configs": active_build_configs,
        "layers_summary": layers_summary,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[SUBSYSTEMS]:
        return  # Already seeded
    
    # Create subsystems
    subsystem_data = [
        SubsystemCreate(
            name="File I/O Module",
            description="Handles file read/write operations with RAII patterns",
            layer="io",
            status="in_progress",
            source_file_path="src/io/file_io.c",
            target_header_path="include/io/file_io.hpp",
            lines_of_code=2500,
            notes="Migrating to std::filesystem and std::fstream"
        ),
        SubsystemCreate(
            name="Network Socket Handler",
            description="TCP/UDP socket management layer",
            layer="network",
            status="pending",
            source_file_path="src/net/socket.c",
            target_header_path="include/net/socket.hpp",
            lines_of_code=4200,
            notes="Planning to use std::expected for error handling"
        ),
        SubsystemCreate(
            name="USB Device Driver",
            description="USB device enumeration and communication",
            layer="device",
            status="completed",
            source_file_path="src/device/usb_driver.c",
            target_header_path="include/device/usb_driver.hpp",
            lines_of_code=1800,
            notes="Successfully migrated using smart pointers"
        ),
        SubsystemCreate(
            name="Serial Port Interface",
            description="RS232/RS485 serial communication",
            layer="device",
            status="in_progress",
            source_file_path="src/device/serial.c",
            target_header_path="include/device/serial.hpp",
            lines_of_code=1200,
            notes="Using std::span for buffer handling"
        ),
        SubsystemCreate(
            name="Memory Mapped I/O",
            description="Direct memory access for hardware registers",
            layer="io",
            status="blocked",
            source_file_path="src/io/mmap.c",
            target_header_path="include/io/mmap.hpp",
            lines_of_code=800,
            notes="Blocked: Waiting for C++23 compiler support for std::mdspan"
        ),
    ]
    
    created_subsystems = []
    for data in subsystem_data:
        result = create_subsystem(store, data)
        if result:
            # Set progress_percent based on status
            if result["status"] == "completed":
                result["progress_percent"] = 100
            elif result["status"] == "in_progress":
                result["progress_percent"] = random.randint(25, 75)
            created_subsystems.append(result)
    
    # Create test suites
    if created_subsystems:
        test_suite_data = [
            TestSuiteCreate(
                name="File I/O Unit Tests",
                description="Unit tests for file operations",
                subsystem_id=created_subsystems[0]["id"],
                test_type="unit",
                test_file_path="tests/io/test_file_io.cpp",
                expected_coverage_percent=85
            ),
            TestSuiteCreate(
                name="File I/O Integration Tests",
                description="Integration tests with filesystem",
                subsystem_id=created_subsystems[0]["id"],
                test_type="integration",
                test_file_path="tests/io/test_file_io_integration.cpp",
                expected_coverage_percent=70
            ),
            TestSuiteCreate(
                name="USB Driver Memory Safety",
                description="AddressSanitizer and memory leak detection",
                subsystem_id=created_subsystems[2]["id"],
                test_type="memory_safety",
                test_file_path="tests/device/test_usb_memory.cpp",
                expected_coverage_percent=90
            ),
            TestSuiteCreate(
                name="Serial Performance Benchmarks",
                description="Throughput and latency measurements",
                subsystem_id=created_subsystems[3]["id"],
                test_type="performance",
                test_file_path="tests/device/bench_serial.cpp",
                expected_coverage_percent=60
            ),
        ]
        
        for data in test_suite_data:
            result = create_test_suite(store, data)
            if result:
                # Simulate some test runs
                if random.random() > 0.3:
                    run_test_suite(store, result["id"])
    
    # Create build configs
    build_config_data = [
        BuildConfigCreate(
            name="Clang 17 Debug",
            description="Debug build with Clang 17 and full sanitizers",
            compiler="clang",
            compiler_version="17.0.6",
            cpp_standard="cpp23",
            cmake_flags="-DCMAKE_BUILD_TYPE=Debug -DENABLE_SANITIZERS=ON",
            sanitizers_enabled=True,
            is_active=True
        ),
        BuildConfigCreate(
            name="GCC 13 Release",
            description="Optimized release build with GCC 13",
            compiler="gcc",
            compiler_version="13.2.0",
            cpp_standard="cpp23",
            cmake_flags="-DCMAKE_BUILD_TYPE=Release -O3 -DNDEBUG",
            sanitizers_enabled=False,
            is_active=True
        ),
        BuildConfigCreate(
            name="MSVC 2022 C++20",
            description="Windows build with MSVC and C++20",
            compiler="msvc",
            compiler_version="19.38",
            cpp_standard="cpp20",
            cmake_flags="/std:c++20 /W4 /WX",
            sanitizers_enabled=False,
            is_active=True
        ),
        BuildConfigCreate(
            name="Clang 16 Legacy",
            description="Legacy build configuration for older systems",
            compiler="clang",
            compiler_version="16.0.0",
            cpp_standard="cpp20",
            cmake_flags="-DCMAKE_BUILD_TYPE=Release",
            sanitizers_enabled=False,
            is_active=False
        ),
    ]
    
    for data in build_config_data:
        create_build_config(store, data)