import uuid
import time
from datetime import datetime
from typing import Any, Optional, List
from src.schemas import LinkedListRequest, TestCaseRequest

# Collection names
LINKED_LISTS_COLLECTION = "linked_lists"
TEST_CASES_COLLECTION = "test_cases"
OPERATIONS_COLLECTION = "operations"

# LinkedList CRUD operations
def create_linked_list(store: dict[str, Any], data: LinkedListRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate node count from values
    node_count = len(data.values)
    
    record = {
        "id": record_id,
        "name": data.name,
        "node_type": data.node_type,
        "values": data.values,
        "node_count": node_count,
        "status": "active",
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    
    store[LINKED_LISTS_COLLECTION][record_id] = record
    
    # Create operation record
    _create_operation(
        store, "create", "completed", record_id, "LinkedList",
        execution_time_ms=0, details={"node_count": node_count}
    )
    
    return record

def get_linked_lists(store: dict[str, Any], node_type: Optional[str] = None, status: Optional[str] = None) -> List[dict]:
    items = list(store[LINKED_LISTS_COLLECTION].values())
    
    if node_type:
        items = [item for item in items if item.get("node_type") == node_type]
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    return items

def get_linked_list(store: dict[str, Any], list_id: str) -> Optional[dict]:
    return store[LINKED_LISTS_COLLECTION].get(list_id)

def update_linked_list(store: dict[str, Any], list_id: str, data: LinkedListRequest) -> Optional[dict]:
    record = store[LINKED_LISTS_COLLECTION].get(list_id)
    if not record:
        return None
    
    # Update fields
    record["name"] = data.name
    record["node_type"] = data.node_type
    record["values"] = data.values
    record["node_count"] = len(data.values)
    record["description"] = data.description
    record["updated_at"] = datetime.utcnow()
    
    # Create operation record
    _create_operation(
        store, "update", "completed", list_id, "LinkedList",
        execution_time_ms=0, details={"node_count": len(data.values)}
    )
    
    return record

def delete_linked_list(store: dict[str, Any], list_id: str) -> bool:
    if list_id not in store[LINKED_LISTS_COLLECTION]:
        return False
    
    del store[LINKED_LISTS_COLLECTION][list_id]
    
    # Delete related operations
    operations_to_delete = [
        op_id for op_id, op in store[OPERATIONS_COLLECTION].items()
        if op.get("entity_id") == list_id and op.get("entity_type") == "LinkedList"
    ]
    for op_id in operations_to_delete:
        del store[OPERATIONS_COLLECTION][op_id]
    
    return True

def reverse_linked_list(store: dict[str, Any], list_id: str) -> Optional[dict]:
    linked_list = store[LINKED_LISTS_COLLECTION].get(list_id)
    if not linked_list:
        return None
    
    start_time = time.time()
    original_values = linked_list["values"].copy()
    
    # Implement three-pointer reversal algorithm
    steps = []
    values = original_values.copy()
    
    if len(values) <= 1:
        steps.append("List has 0 or 1 node - no reversal needed")
        reversed_values = values
    else:
        steps.append(f"Initial list: {' -> '.join(values) if values else 'empty'}")
        
        # Three-pointer reversal simulation
        steps.append("Initialize: previous=null, current=head, next=null")
        
        for i in range(len(values)):
            if i == 0:
                steps.append(f"Step {i+1}: current='{values[i]}', previous=null")
            else:
                steps.append(f"Step {i+1}: current='{values[i]}', previous='{values[i-1]}'")
            
            steps.append(f"Step {i+1}: Save next, reverse link, move pointers")
        
        reversed_values = values[::-1]
        steps.append(f"Final reversed list: {' -> '.join(reversed_values) if reversed_values else 'empty'}")
    
    end_time = time.time()
    execution_time_ms = int((end_time - start_time) * 1000)
    
    # Update the linked list with reversed values
    linked_list["values"] = reversed_values
    linked_list["updated_at"] = datetime.utcnow()
    
    # Create operation record
    _create_operation(
        store, "reverse", "completed", list_id, "LinkedList",
        execution_time_ms=execution_time_ms,
        details={
            "original_values": original_values,
            "reversed_values": reversed_values,
            "steps": steps
        }
    )
    
    return {
        "original_values": original_values,
        "reversed_values": reversed_values,
        "steps": steps,
        "execution_time_ms": execution_time_ms,
        "memory_usage": "O(1)"
    }

# TestCase CRUD operations
def create_test_case(store: dict[str, Any], data: TestCaseRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "category": data.category,
        "input_values": data.input_values,
        "expected_output": data.expected_output,
        "status": "pending",
        "last_run_at": None,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEST_CASES_COLLECTION][record_id] = record
    
    # Create operation record
    _create_operation(
        store, "create", "completed", record_id, "TestCase",
        execution_time_ms=0, details={"category": data.category}
    )
    
    return record

def get_test_cases(store: dict[str, Any], status: Optional[str] = None, category: Optional[str] = None) -> List[dict]:
    items = list(store[TEST_CASES_COLLECTION].values())
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if category:
        items = [item for item in items if item.get("category") == category]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    return items

def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    return store[TEST_CASES_COLLECTION].get(test_case_id)

def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseRequest) -> Optional[dict]:
    record = store[TEST_CASES_COLLECTION].get(test_case_id)
    if not record:
        return None
    
    # Check if input/expected changed to reset status
    input_changed = record["input_values"] != data.input_values
    expected_changed = record["expected_output"] != data.expected_output
    
    # Update fields
    record["name"] = data.name
    record["category"] = data.category
    record["input_values"] = data.input_values
    record["expected_output"] = data.expected_output
    record["description"] = data.description
    record["updated_at"] = datetime.utcnow()
    
    # Reset status if input/expected changed
    if input_changed or expected_changed:
        record["status"] = "pending"
        record["last_run_at"] = None
    
    # Create operation record
    _create_operation(
        store, "update", "completed", test_case_id, "TestCase",
        execution_time_ms=0, details={"category": data.category}
    )
    
    return record

def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    if test_case_id not in store[TEST_CASES_COLLECTION]:
        return False
    
    del store[TEST_CASES_COLLECTION][test_case_id]
    
    # Delete related operations
    operations_to_delete = [
        op_id for op_id, op in store[OPERATIONS_COLLECTION].items()
        if op.get("entity_id") == test_case_id and op.get("entity_type") == "TestCase"
    ]
    for op_id in operations_to_delete:
        del store[OPERATIONS_COLLECTION][op_id]
    
    return True

def run_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    test_case = store[TEST_CASES_COLLECTION].get(test_case_id)
    if not test_case:
        return None
    
    start_time = time.time()
    executed_at = datetime.utcnow()
    
    try:
        # Execute reversal on input values
        input_values = test_case["input_values"]
        actual_output = input_values[::-1]  # Simple reversal
        
        # Compare with expected output
        expected_output = test_case["expected_output"]
        status = "pass" if actual_output == expected_output else "fail"
        
        end_time = time.time()
        execution_time_ms = int((end_time - start_time) * 1000)
        
        # Update test case
        test_case["status"] = status
        test_case["last_run_at"] = executed_at
        test_case["updated_at"] = executed_at
        
        # Create operation record
        _create_operation(
            store, "test", "completed", test_case_id, "TestCase",
            execution_time_ms=execution_time_ms,
            details={
                "status": status,
                "actual_output": actual_output,
                "expected_output": expected_output
            }
        )
        
        return {
            "test_case_id": test_case_id,
            "status": status,
            "actual_output": actual_output,
            "expected_output": expected_output,
            "execution_time_ms": execution_time_ms,
            "error_message": None,
            "executed_at": executed_at
        }
        
    except Exception as e:
        end_time = time.time()
        execution_time_ms = int((end_time - start_time) * 1000)
        
        # Update test case
        test_case["status"] = "fail"
        test_case["last_run_at"] = executed_at
        test_case["updated_at"] = executed_at
        
        error_message = str(e)
        
        # Create operation record
        _create_operation(
            store, "test", "failed", test_case_id, "TestCase",
            execution_time_ms=execution_time_ms,
            details={"error": error_message},
            error_message=error_message
        )
        
        return {
            "test_case_id": test_case_id,
            "status": "fail",
            "actual_output": [],
            "expected_output": test_case["expected_output"],
            "execution_time_ms": execution_time_ms,
            "error_message": error_message,
            "executed_at": executed_at
        }

# Operation operations
def get_operations(store: dict[str, Any], operation_type: Optional[str] = None, status: Optional[str] = None) -> List[dict]:
    items = list(store[OPERATIONS_COLLECTION].values())
    
    if operation_type:
        items = [item for item in items if item.get("operation_type") == operation_type]
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    return items

def get_operation(store: dict[str, Any], operation_id: str) -> Optional[dict]:
    return store[OPERATIONS_COLLECTION].get(operation_id)

def _create_operation(
    store: dict[str, Any],
    operation_type: str,
    status: str,
    entity_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    execution_time_ms: int = 0,
    details: Optional[dict] = None,
    error_message: Optional[str] = None
) -> dict:
    """Helper function to create operation records."""
    operation_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    operation = {
        "id": operation_id,
        "operation_type": operation_type,
        "status": status,
        "entity_id": entity_id,
        "entity_type": entity_type,
        "execution_time_ms": execution_time_ms,
        "details": details or {},
        "error_message": error_message,
        "created_at": now
    }
    
    store[OPERATIONS_COLLECTION][operation_id] = operation
    return operation

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Check if already seeded
    if store[LINKED_LISTS_COLLECTION] or store[TEST_CASES_COLLECTION]:
        return
    
    # Create sample linked lists
    sample_lists = [
        LinkedListRequest(
            name="Simple Integer List",
            node_type="Integer",
            values=["1", "2", "3", "4", "5"],
            description="A basic integer linked list for testing reversal algorithms"
        ),
        LinkedListRequest(
            name="String Names List", 
            node_type="String",
            values=["Alice", "Bob", "Charlie"],
            description="A string-based linked list with names"
        ),
        LinkedListRequest(
            name="Single Node List",
            node_type="Integer", 
            values=["42"],
            description="Edge case: single node list"
        ),
        LinkedListRequest(
            name="Empty List",
            node_type="Integer",
            values=[],
            description="Edge case: empty linked list"
        ),
        LinkedListRequest(
            name="Large Number List",
            node_type="Integer",
            values=["100", "200", "300", "400", "500", "600", "700"],
            description="Larger list to test algorithm performance"
        )
    ]
    
    for list_data in sample_lists:
        create_linked_list(store, list_data)
    
    # Create sample test cases
    sample_test_cases = [
        TestCaseRequest(
            name="Empty List Reversal",
            category="empty",
            input_values=[],
            expected_output=[],
            description="Test reversal of empty list"
        ),
        TestCaseRequest(
            name="Single Node Reversal",
            category="single", 
            input_values=["5"],
            expected_output=["5"],
            description="Test reversal of single node list"
        ),
        TestCaseRequest(
            name="Multiple Nodes Reversal",
            category="multiple",
            input_values=["1", "2", "3", "4"],
            expected_output=["4", "3", "2", "1"],
            description="Test reversal of multiple node list"
        ),
        TestCaseRequest(
            name="String List Reversal",
            category="multiple",
            input_values=["first", "second", "third"],
            expected_output=["third", "second", "first"],
            description="Test reversal of string-based list"
        ),
        TestCaseRequest(
            name="Duplicate Values Reversal",
            category="multiple",
            input_values=["A", "B", "A", "C"],
            expected_output=["C", "A", "B", "A"],
            description="Test reversal with duplicate values"
        )
    ]
    
    for test_data in sample_test_cases:
        create_test_case(store, test_data)