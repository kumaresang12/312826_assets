from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PackageRequest, PackageResponse, PaginatedPackageResponse,
    TestFileRequest, TestFileResponse, PaginatedTestFileResponse,
    MigrationResponse, PaginatedMigrationResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/packages", response_model=PaginatedPackageResponse)
def get_packages(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_packages(
        store,
        status=status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/packages", response_model=PackageResponse, status_code=201)
def create_package(
    body: PackageRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_package(store, body)

@router.get("/packages/{id}", response_model=PackageResponse)
def get_package(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    package = core.get_package(store, id)
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    return package

@router.put("/packages/{id}", response_model=PackageResponse)
def update_package(
    id: str,
    body: PackageRequest,
    store: dict[str, Any] = Depends(get_store)
):
    package = core.update_package(store, id, body)
    if not package:
        raise HTTPException(status_code=404, detail="Package not found")
    return package

@router.delete("/packages/{id}", status_code=204)
def delete_package(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_package(store, id):
        raise HTTPException(status_code=404, detail="Package not found")

@router.post("/packages/{package_id}/migration", response_model=MigrationResponse)
def start_migration(
    package_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    migration = core.start_migration(store, package_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Package not found")
    return migration

@router.get("/test-files", response_model=PaginatedTestFileResponse)
def get_test_files(
    package_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    framework: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_files(
        store,
        package_id=package_id,
        status=status,
        framework=framework,
        search=search,
        page=page,
        page_size=page_size
    )

@router.get("/test-files/{id}", response_model=TestFileResponse)
def get_test_file(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test_file = core.get_test_file(store, id)
    if not test_file:
        raise HTTPException(status_code=404, detail="Test file not found")
    return test_file

@router.put("/test-files/{id}", response_model=TestFileResponse)
def update_test_file(
    id: str,
    body: TestFileRequest,
    store: dict[str, Any] = Depends(get_store)
):
    test_file = core.update_test_file(store, id, body)
    if not test_file:
        raise HTTPException(status_code=404, detail="Test file not found")
    return test_file

@router.get("/migrations", response_model=PaginatedMigrationResponse)
def get_migrations(
    package_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migrations(
        store,
        package_id=package_id,
        status=status,
        page=page,
        page_size=page_size
    )

@router.get("/migrations/{id}", response_model=MigrationResponse)
def get_migration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    migration = core.get_migration(store, id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    return migration

@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)