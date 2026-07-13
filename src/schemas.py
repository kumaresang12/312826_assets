from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# LinkedList Schemas
class LinkedListBase(BaseModel):
    name: str = Field(..., max_length=100)
    node_type: Literal["Integer", "String"]
    values: List[str] = Field(..., max_items=20)
    description: Optional[str] = Field(None, max_length=500)

class LinkedListRequest(LinkedListBase):
    pass

class LinkedListUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    node_type: Optional[Literal["Integer", "String"]] = None
    values: Optional[List[str]] = Field(None, max_items=20)
    description: Optional[str] = Field(None, max_length=500)

class LinkedListResponse(LinkedListBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    node_count: int = Field(..., ge=0)
    status: Literal["active", "archived"] = "active"
    created_at: datetime
    updated_at: datetime

# TestCase Schemas
class TestCaseBase(BaseModel):
    name: str = Field(..., max_length=100)
    category: Literal["empty", "single", "multiple"]
    input_values: List[str] = Field(..., max_items=20)
    expected_output: List[str] = Field(..., max_items=20)
    description: Optional[str] = Field(None, max_length=500)

class TestCaseRequest(TestCaseBase):
    pass

class TestCaseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["empty", "single", "multiple"]] = None
    input_values: Optional[List[str]] = Field(None, max_items=20)
    expected_output: Optional[List[str]] = Field(None, max_items=20)
    description: Optional[str] = Field(None, max_length=500)

class TestCaseResponse(TestCaseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pass", "fail", "pending"] = "pending"
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Operation Schemas
class OperationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    operation_type: Literal["reverse", "create", "update", "test"]
    status: Literal["completed", "failed"]
    entity_id: Optional[str] = None
    entity_type: Optional[Literal["LinkedList", "TestCase"]] = None
    execution_time_ms: int = Field(..., ge=0)
    details: dict[str, Any] = {}
    error_message: Optional[str] = None
    created_at: datetime

# Reversal Result Schema
class ReversalResultResponse(BaseModel):
    original_values: List[str]
    reversed_values: List[str]
    steps: List[str]
    execution_time_ms: int = Field(..., ge=0)
    memory_usage: str

# Test Execution Schema
class TestExecutionResponse(BaseModel):
    test_case_id: str
    status: Literal["pass", "fail"]
    actual_output: List[str]
    expected_output: List[str]
    execution_time_ms: int = Field(..., ge=0)
    error_message: Optional[str] = None
    executed_at: datetime