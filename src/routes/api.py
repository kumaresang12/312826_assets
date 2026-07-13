from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    LinkedListRequest, LinkedListResponse, LinkedListUpdate,
    TestCaseRequest, TestCaseResponse, TestCaseUpdate,
    OperationResponse, ReversalResultResponse, TestExecutionResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# LinkedList endpoints
@router.get("/lists", response_model=List[LinkedListResponse])
def get_lists(
    node_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_linked_lists(store, node_type=node_type, status=status)

@router.post("/lists", response_model=LinkedListResponse, status_code=201)
def create_list(
    body: LinkedListRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_linked_list(store, body)

@router.get("/lists/{id}", response_model=LinkedListResponse)
def get_list(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    linked_list = core.get_linked_list(store, id)
    if not linked_list:
        raise HTTPException(status_code=404, detail="LinkedList not found")
    return linked_list

@router.put("/lists/{id}", response_model=LinkedListResponse)
def update_list(
    id: str,
    body: LinkedListRequest,
    store: dict[str, Any] = Depends(get_store)
):
    linked_list = core.update_linked_list(store, id, body)
    if not linked_list:
        raise HTTPException(status_code=404, detail="LinkedList not found")
    return linked_list

@router.delete("/lists/{id}", status_code=204)
def delete_list(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_linked_list(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="LinkedList not found")

@router.post("/lists/{id}/reverse", response_model=ReversalResultResponse)
def reverse_list(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reverse_linked_list(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="LinkedList not found")
    return result

# TestCase endpoints
@router.get("/test-cases", response_model=List[TestCaseResponse])
def get_test_cases(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_cases(store, status=status, category=category)

@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_case(store, body)

@router.get("/test-cases/{id}", response_model=TestCaseResponse)
def get_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test_case = core.get_test_case(store, id)
    if not test_case:
        raise HTTPException(status_code=404, detail="TestCase not found")
    return test_case

@router.put("/test-cases/{id}", response_model=TestCaseResponse)
def update_test_case(
    id: str,
    body: TestCaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    test_case = core.update_test_case(store, id, body)
    if not test_case:
        raise HTTPException(status_code=404, detail="TestCase not found")
    return test_case

@router.delete("/test-cases/{id}", status_code=204)
def delete_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_case(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="TestCase not found")

@router.post("/test-cases/{id}/run", response_model=TestExecutionResponse)
def run_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.run_test_case(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="TestCase not found")
    return result

# Operation endpoints
@router.get("/operations", response_model=List[OperationResponse])
def get_operations(
    operation_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_operations(store, operation_type=operation_type, status=status)

@router.get("/operations/{id}", response_model=OperationResponse)
def get_operation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    operation = core.get_operation(store, id)
    if not operation:
        raise HTTPException(status_code=404, detail="Operation not found")
    return operation