from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from datetime import date
from src.database import get_store
from src.schemas import (
    Component, ComponentRequest, ComponentListResponse,
    Test, TestRequest, TestListResponse,
    Execution, ExecutionListResponse
)
from src.services import core

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def get_components(
    wave: Optional[int] = Query(None, ge=1, le=7),
    status: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store=store,
        wave=wave,
        status=status,
        type=type,
        priority=priority,
        page=page,
        page_size=page_size
    )

@router.post("/components", response_model=Component, status_code=201)
def create_component(
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_component(store, body)

@router.get("/components/{id}", response_model=Component)
def get_component(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    component = core.get_component(store, id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{id}", response_model=Component)
def update_component(
    id: str = Path(...),
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.update_component(store, id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_component(store, id):
        raise HTTPException(status_code=404, detail="Component not found")

# Test endpoints
@router.get("/tests", response_model=TestListResponse)
def get_tests(
    component_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tests(
        store=store,
        component_id=component_id,
        type=type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/tests", response_model=Test, status_code=201)
def create_test(
    body: TestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify component exists
    if not core.get_component(store, body.component_id):
        raise HTTPException(status_code=404, detail="Component not found")
    return core.create_test(store, body)

@router.get("/tests/{id}", response_model=Test)
def get_test(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    test = core.get_test(store, id)
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    return test

@router.put("/tests/{id}", response_model=Test)
def update_test(
    id: str = Path(...),
    body: TestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify component exists if component_id is being updated
    if not core.get_component(store, body.component_id):
        raise HTTPException(status_code=404, detail="Component not found")
    
    test = core.update_test(store, id, body)
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    return test

@router.delete("/tests/{id}", status_code=204)
def delete_test(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_test(store, id):
        raise HTTPException(status_code=404, detail="Test not found")

@router.post("/tests/{id}/run", response_model=Test)
def run_test(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    test = core.run_test(store, id)
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    return test

# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def get_executions(
    test_id: Optional[str] = Query(None),
    component_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_executions(
        store=store,
        test_id=test_id,
        component_id=component_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )

@router.get("/executions/{id}", response_model=Execution)
def get_execution(
    id: str = Path(...),
    store: dict[str, Any] = Depends(get_store)
):
    execution = core.get_execution(store, id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution