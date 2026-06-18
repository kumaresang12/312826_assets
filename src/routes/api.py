from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationCreate, MigrationUpdate, MigrationResponse, PaginatedMigrations, MigrationStats,
    TestResultCreate, TestResultUpdate, TestResultResponse, PaginatedTestResults,
    IncidentCreate, IncidentUpdate, IncidentResponse, PaginatedIncidents
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Migration endpoints
@router.get("/migrations", response_model=PaginatedMigrations)
def list_migrations(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    migration_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migrations(
        store,
        search=search,
        status=status,
        migration_type=migration_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migrations", response_model=MigrationResponse, status_code=201)
def create_migration(
    body: MigrationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration(store, body)


@router.get("/migrations/stats", response_model=MigrationStats)
def get_migration_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_migration_stats(store)


@router.get("/migrations/{migration_id}", response_model=MigrationResponse)
def get_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration(store, migration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.put("/migrations/{migration_id}", response_model=MigrationResponse)
def update_migration(
    migration_id: str,
    body: MigrationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration(store, migration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.delete("/migrations/{migration_id}", status_code=204)
def delete_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration(store, migration_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration not found")
    return None


# TestResult endpoints
@router.get("/test-results", response_model=PaginatedTestResults)
def list_test_results(
    migration_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_results(
        store,
        migration_id=migration_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate migration exists
    if not core.get_migration(store, body.migration_id):
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_test_result(store, body)


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.put("/test-results/{test_result_id}", response_model=TestResultResponse)
def update_test_result(
    test_result_id: str,
    body: TestResultUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_result(store, test_result_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_result(store, test_result_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Incident endpoints
@router.get("/incidents", response_model=PaginatedIncidents)
def list_incidents(
    migration_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="reported_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        migration_id=migration_id,
        severity=severity,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate migration exists
    if not core.get_migration(store, body.migration_id):
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_incident(store, body)


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, incident_id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, incident_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_incident(store, incident_id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None