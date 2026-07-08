from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, PaginatedServicesResponse,
    EndpointCreate, EndpointUpdate, EndpointResponse, PaginatedEndpointsResponse,
    TestResultCreate, TestResultUpdate, TestResultResponse, PaginatedTestResultsResponse
)
from src.services import core

router = APIRouter()

# Service endpoints
@router.get("/services", response_model=PaginatedServicesResponse)
def get_services(
    status: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_services(store, status=status, type=type, page=page, page_size=page_size)

@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(body: ServiceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_service(store, body)

@router.get("/services/{id}", response_model=ServiceResponse)
def get_service(id: str, store: dict[str, Any] = Depends(get_store)):
    service = core.get_service(store, id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/services/{id}", response_model=ServiceResponse)
def update_service(id: str, body: ServiceUpdate, store: dict[str, Any] = Depends(get_store)):
    service = core.update_service(store, id, body)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.delete("/services/{id}", status_code=204)
def delete_service(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_service(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Service not found")
    return Response(status_code=204)

# Endpoint endpoints
@router.get("/endpoints", response_model=PaginatedEndpointsResponse)
def get_endpoints(
    service_id: Optional[str] = Query(None),
    method: Optional[str] = Query(None),
    migration_status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_endpoints(
        store, 
        service_id=service_id, 
        method=method, 
        migration_status=migration_status, 
        page=page, 
        page_size=page_size
    )

@router.post("/endpoints", response_model=EndpointResponse, status_code=201)
def create_endpoint(body: EndpointCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_endpoint(store, body)

@router.get("/endpoints/{id}", response_model=EndpointResponse)
def get_endpoint(id: str, store: dict[str, Any] = Depends(get_store)):
    endpoint = core.get_endpoint(store, id)
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    return endpoint

@router.put("/endpoints/{id}", response_model=EndpointResponse)
def update_endpoint(id: str, body: EndpointUpdate, store: dict[str, Any] = Depends(get_store)):
    endpoint = core.update_endpoint(store, id, body)
    if not endpoint:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    return endpoint

@router.delete("/endpoints/{id}", status_code=204)
def delete_endpoint(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_endpoint(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Endpoint not found")
    return Response(status_code=204)

# Test Result endpoints
@router.get("/test-results", response_model=PaginatedTestResultsResponse)
def get_test_results(
    service_id: Optional[str] = Query(None),
    endpoint_id: Optional[str] = Query(None),
    test_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_results(
        store,
        service_id=service_id,
        endpoint_id=endpoint_id,
        test_type=test_type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(body: TestResultCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_test_result(store, body)

@router.get("/test-results/{id}", response_model=TestResultResponse)
def get_test_result(id: str, store: dict[str, Any] = Depends(get_store)):
    test_result = core.get_test_result(store, id)
    if not test_result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return test_result

@router.put("/test-results/{id}", response_model=TestResultResponse)
def update_test_result(id: str, body: TestResultUpdate, store: dict[str, Any] = Depends(get_store)):
    test_result = core.update_test_result(store, id, body)
    if not test_result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return test_result

@router.delete("/test-results/{id}", status_code=204)
def delete_test_result(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_test_result(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return Response(status_code=204)