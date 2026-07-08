from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, PaginatedServiceResponse,
    ValidationTestCreate, ValidationTestUpdate, ValidationTestResponse, PaginatedValidationTestResponse,
    ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemResponse
)
from src.services import core

router = APIRouter()

# Services
@router.get("/services", response_model=PaginatedServiceResponse)
def get_services(
    status: Optional[str] = Query(None, regex="^(pending|in_progress|completed|failed)$"),
    complexity: Optional[str] = Query(None, regex="^(low|medium|high)$"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_services(store, status=status, complexity=complexity, search=search, page=page, page_size=page_size)

@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_service(store, body)

@router.get("/services/{id}", response_model=ServiceResponse)
def get_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.get_service(store, id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/services/{id}", response_model=ServiceResponse)
def update_service(
    id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.update_service(store, id, body)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.delete("/services/{id}", status_code=204)
def delete_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_service(store, id):
        raise HTTPException(status_code=404, detail="Service not found")

# Validation Tests
@router.get("/validation-tests", response_model=PaginatedValidationTestResponse)
def get_validation_tests(
    service_id: Optional[str] = Query(None),
    test_type: Optional[str] = Query(None, regex="^(authentication|authorization|api_compatibility|regression|security|performance)$"),
    status: Optional[str] = Query(None, regex="^(pending|running|passed|failed)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_validation_tests(store, service_id=service_id, test_type=test_type, status=status, page=page, page_size=page_size)

@router.post("/validation-tests", response_model=ValidationTestResponse, status_code=201)
def create_validation_test(
    body: ValidationTestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_validation_test(store, body)

@router.get("/validation-tests/{id}", response_model=ValidationTestResponse)
def get_validation_test(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test = core.get_validation_test(store, id)
    if not test:
        raise HTTPException(status_code=404, detail="Validation test not found")
    return test

@router.put("/validation-tests/{id}", response_model=ValidationTestResponse)
def update_validation_test(
    id: str,
    body: ValidationTestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    test = core.update_validation_test(store, id, body)
    if not test:
        raise HTTPException(status_code=404, detail="Validation test not found")
    return test

@router.delete("/validation-tests/{id}", status_code=204)
def delete_validation_test(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_validation_test(store, id):
        raise HTTPException(status_code=404, detail="Validation test not found")

@router.post("/validation-tests/{id}/execute", response_model=ValidationTestResponse)
def execute_validation_test(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test = core.execute_validation_test(store, id)
    if not test:
        raise HTTPException(status_code=404, detail="Validation test not found")
    return test

# Migration Checklist
@router.get("/migration-checklist", response_model=List[ChecklistItemResponse])
def get_migration_checklist(
    service_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None, regex="^(monitoring|security|deployment|documentation|rollback)$"),
    status: Optional[str] = Query(None, regex="^(pending|in_progress|completed)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_checklist_items(store, service_id=service_id, category=category, status=status)

@router.post("/migration-checklist", response_model=ChecklistItemResponse, status_code=201)
def create_checklist_item(
    body: ChecklistItemCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_checklist_item(store, body)

@router.put("/migration-checklist/{id}", response_model=ChecklistItemResponse)
def update_checklist_item(
    id: str,
    body: ChecklistItemUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    item = core.update_checklist_item(store, id, body)
    if not item:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    return item