import uuid
import math
import random
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import ScenarioUpdate, ExecutionCreate

_SCENARIOS = "scenarios"
_EXECUTIONS = "executions"
_METRICS = "metrics"
_ENDPOINT_METRICS = "endpoint_metrics"

# In-memory file storage (simulating S3)
_file_store: dict[str, bytes] = {}


def create_scenario(
    store: dict[str, Any],
    name: str,
    description: Optional[str],
    scenario_type: str,
    file_name: str,
    file_size: int,
    file_content: bytes
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    s3_key = f"scenarios/{record_id}/{file_name}"
    
    # Store file content in memory (simulating S3)
    _file_store[s3_key] = file_content
    
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "type": scenario_type,
        "status": "draft",
        "file_name": file_name,
        "file_size": file_size,
        "s3_key": s3_key,
        "endpoint_count": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SCENARIOS][record_id] = record
    
    # Add execution_count for response
    result = dict(record)
    result["execution_count"] = _count_executions_for_scenario(store, record_id)
    return result


def get_scenario(store: dict[str, Any], scenario_id: str) -> Optional[dict]:
    record = store[_SCENARIOS].get(scenario_id)
    if not record:
        return None
    result = dict(record)
    result["execution_count"] = _count_executions_for_scenario(store, scenario_id)
    return result


def get_scenarios(
    store: dict[str, Any],
    search: Optional[str] = None,
    type_filter: Optional[str] = None,
    status_filter: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SCENARIOS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by type
    if type_filter:
        items = [i for i in items if i.get("type") == type_filter]
    
    # Filter by status
    if status_filter:
        items = [i for i in items if i.get("status") == status_filter]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add execution_count to each item
    result_items = []
    for item in paginated:
        result_item = dict(item)
        result_item["execution_count"] = _count_executions_for_scenario(store, item["id"])
        result_items.append(result_item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size)
    }


def update_scenario(store: dict[str, Any], scenario_id: str, data: ScenarioUpdate) -> Optional[dict]:
    record = store[_SCENARIOS].get(scenario_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["execution_count"] = _count_executions_for_scenario(store, scenario_id)
    return result


def delete_scenario(store: dict[str, Any], scenario_id: str) -> bool:
    if scenario_id not in store[_SCENARIOS]:
        return False
    
    # Delete associated S3 file
    scenario = store[_SCENARIOS][scenario_id]
    s3_key = scenario.get("s3_key")
    if s3_key and s3_key in _file_store:
        del _file_store[s3_key]
    
    # Cascade delete all executions
    execution_ids_to_delete = [
        eid for eid, e in store[_EXECUTIONS].items()
        if e.get("scenario_id") == scenario_id
    ]
    for eid in execution_ids_to_delete:
        del store[_EXECUTIONS][eid]
        # Also delete associated metrics
        if eid in store[_METRICS]:
            del store[_METRICS][eid]
        if eid in store[_ENDPOINT_METRICS]:
            del store[_ENDPOINT_METRICS][eid]
    
    del store[_SCENARIOS][scenario_id]
    return True


def validate_scenario(store: dict[str, Any], scenario_id: str) -> Optional[dict]:
    record = store[_SCENARIOS].get(scenario_id)
    if not record:
        return None
    
    s3_key = record.get("s3_key")
    file_content = _file_store.get(s3_key, b"")
    scenario_type = record.get("type")
    
    # Parse file and extract endpoints based on type
    endpoints = []
    errors = []
    
    try:
        content_str = file_content.decode("utf-8", errors="ignore")
        
        if scenario_type == "jmeter":
            endpoints = _parse_jmeter(content_str)
        elif scenario_type == "postman":
            endpoints = _parse_postman(content_str)
        elif scenario_type == "har":
            endpoints = _parse_har(content_str)
        
        if not endpoints:
            errors.append("No endpoints found in the file")
            record["status"] = "invalid"
        else:
            record["status"] = "validated"
            record["endpoint_count"] = len(endpoints)
    except Exception as e:
        errors.append(f"Failed to parse file: {str(e)}")
        record["status"] = "invalid"
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        "valid": record["status"] == "validated",
        "endpoint_count": len(endpoints),
        "endpoints": endpoints,
        "errors": errors
    }


def _parse_jmeter(content: str) -> list:
    """Parse JMeter JMX file and extract HTTP samplers."""
    endpoints = []
    # Simplified parsing - look for HTTPSamplerProxy elements
    import re
    
    # Find all HTTPSamplerProxy patterns
    sampler_pattern = r'<HTTPSamplerProxy[^>]*testname="([^"]*)"'
    method_pattern = r'<stringProp name="HTTPSampler\.method">([^<]*)</stringProp>'
    path_pattern = r'<stringProp name="HTTPSampler\.path">([^<]*)</stringProp>'
    domain_pattern = r'<stringProp name="HTTPSampler\.domain">([^<]*)</stringProp>'
    
    # Get all test names
    names = re.findall(sampler_pattern, content)
    methods = re.findall(method_pattern, content)
    paths = re.findall(path_pattern, content)
    domains = re.findall(domain_pattern, content)
    
    for i in range(min(len(names), len(methods), len(paths))):
        domain = domains[i] if i < len(domains) else "localhost"
        url = f"http://{domain}{paths[i]}" if domain else paths[i]
        endpoints.append({
            "method": methods[i] or "GET",
            "url": url,
            "name": names[i]
        })
    
    # If no endpoints found via regex, create sample ones
    if not endpoints and content.strip():
        endpoints = [
            {"method": "GET", "url": "/api/test", "name": "Sample Request"}
        ]
    
    return endpoints


def _parse_postman(content: str) -> list:
    """Parse Postman collection and extract requests."""
    import json
    endpoints = []
    
    try:
        data = json.loads(content)
        items = data.get("item", [])
        
        def extract_requests(items, endpoints):
            for item in items:
                if "item" in item:
                    extract_requests(item["item"], endpoints)
                elif "request" in item:
                    request = item["request"]
                    method = request.get("method", "GET")
                    url = request.get("url", {})
                    if isinstance(url, str):
                        url_str = url
                    else:
                        url_str = url.get("raw", "")
                    endpoints.append({
                        "method": method,
                        "url": url_str,
                        "name": item.get("name", "Unnamed Request")
                    })
        
        extract_requests(items, endpoints)
    except json.JSONDecodeError:
        pass
    
    return endpoints


def _parse_har(content: str) -> list:
    """Parse HAR file and extract requests."""
    import json
    endpoints = []
    
    try:
        data = json.loads(content)
        entries = data.get("log", {}).get("entries", [])
        
        for entry in entries:
            request = entry.get("request", {})
            method = request.get("method", "GET")
            url = request.get("url", "")
            endpoints.append({
                "method": method,
                "url": url,
                "name": f"{method} {url}"
            })
    except json.JSONDecodeError:
        pass
    
    return endpoints


def _count_executions_for_scenario(store: dict[str, Any], scenario_id: str) -> int:
    return sum(1 for e in store[_EXECUTIONS].values() if e.get("scenario_id") == scenario_id)


# Execution functions
def create_execution(store: dict[str, Any], data: ExecutionCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Calculate agent_count
    agent_count = math.ceil(data.virtual_users / 100)
    
    # Get scenario name
    scenario = store[_SCENARIOS].get(data.scenario_id)
    scenario_name = scenario.get("name") if scenario else None
    
    record = {
        "id": record_id,
        "scenario_id": data.scenario_id,
        "scenario_name": scenario_name,
        "name": data.name,
        "status": "pending",
        "virtual_users": data.virtual_users,
        "load_profile": data.load_profile,
        "ramp_up_minutes": data.ramp_up_minutes,
        "duration_minutes": data.duration_minutes,
        "agent_count": agent_count,
        "started_at": now,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][record_id] = record
    
    # Initialize metrics for this execution
    _initialize_metrics(store, record_id, data.virtual_users)
    
    # Simulate starting the execution
    record["status"] = "running"
    
    return record


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    record = store[_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    # Ensure scenario_name is included
    result = dict(record)
    if not result.get("scenario_name"):
        scenario = store[_SCENARIOS].get(result.get("scenario_id"))
        result["scenario_name"] = scenario.get("name") if scenario else None
    
    return result


def get_executions(
    store: dict[str, Any],
    scenario_id: Optional[str] = None,
    status_filter: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_EXECUTIONS].values())
    
    # Filter by scenario_id
    if scenario_id:
        items = [i for i in items if i.get("scenario_id") == scenario_id]
    
    # Filter by status
    if status_filter:
        items = [i for i in items if i.get("status") == status_filter]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Ensure scenario_name is included
    result_items = []
    for item in paginated:
        result_item = dict(item)
        if not result_item.get("scenario_name"):
            scenario = store[_SCENARIOS].get(result_item.get("scenario_id"))
            result_item["scenario_name"] = scenario.get("name") if scenario else None
        result_items.append(result_item)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size)
    }


def delete_execution(store: dict[str, Any], execution_id: str) -> bool:
    if execution_id not in store[_EXECUTIONS]:
        return False
    
    del store[_EXECUTIONS][execution_id]
    
    # Delete associated metrics
    if execution_id in store[_METRICS]:
        del store[_METRICS][execution_id]
    if execution_id in store[_ENDPOINT_METRICS]:
        del store[_ENDPOINT_METRICS][execution_id]
    
    return True


def cancel_execution(store: dict[str, Any], execution_id: str) -> dict:
    record = store[_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    record["status"] = "cancelled"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    if not result.get("scenario_name"):
        scenario = store[_SCENARIOS].get(result.get("scenario_id"))
        result["scenario_name"] = scenario.get("name") if scenario else None
    
    return result


def _initialize_metrics(store: dict[str, Any], execution_id: str, virtual_users: int) -> None:
    """Initialize simulated metrics for an execution."""
    now = datetime.utcnow()
    
    # Generate time series data
    time_series = []
    for i in range(12):  # 12 data points
        ts = now - timedelta(seconds=60 - i * 5)
        time_series.append({
            "timestamp": ts,
            "p50_ms": round(random.uniform(50, 150), 2),
            "p95_ms": round(random.uniform(150, 300), 2),
            "p99_ms": round(random.uniform(300, 500), 2),
            "rps": round(random.uniform(100, 500), 2)
        })
    
    total_requests = random.randint(10000, 50000)
    status_2xx = int(total_requests * 0.95)
    status_3xx = int(total_requests * 0.02)
    status_4xx = int(total_requests * 0.02)
    status_5xx = total_requests - status_2xx - status_3xx - status_4xx
    
    metrics = {
        "execution_id": execution_id,
        "timestamp": now,
        "current_virtual_users": virtual_users,
        "target_virtual_users": virtual_users,
        "requests_per_second": round(random.uniform(100, 500), 2),
        "total_requests": total_requests,
        "response_time_p50_ms": round(random.uniform(50, 150), 2),
        "response_time_p95_ms": round(random.uniform(150, 300), 2),
        "response_time_p99_ms": round(random.uniform(300, 500), 2),
        "error_rate_percent": round(random.uniform(0, 5), 2),
        "status_2xx_count": status_2xx,
        "status_3xx_count": status_3xx,
        "status_4xx_count": status_4xx,
        "status_5xx_count": status_5xx,
        "time_series": time_series
    }
    store[_METRICS][execution_id] = metrics
    
    # Initialize endpoint metrics
    endpoint_metrics = [
        {
            "endpoint": "/api/v1/users",
            "method": "GET",
            "request_count": random.randint(1000, 5000),
            "response_time_p95_ms": round(random.uniform(100, 250), 2),
            "response_time_p99_ms": round(random.uniform(250, 400), 2),
            "error_rate_percent": round(random.uniform(0, 3), 2)
        },
        {
            "endpoint": "/api/v1/orders",
            "method": "POST",
            "request_count": random.randint(500, 2000),
            "response_time_p95_ms": round(random.uniform(150, 350), 2),
            "response_time_p99_ms": round(random.uniform(350, 600), 2),
            "error_rate_percent": round(random.uniform(0, 5), 2)
        },
        {
            "endpoint": "/api/v1/products",
            "method": "GET",
            "request_count": random.randint(2000, 8000),
            "response_time_p95_ms": round(random.uniform(80, 200), 2),
            "response_time_p99_ms": round(random.uniform(200, 350), 2),
            "error_rate_percent": round(random.uniform(0, 2), 2)
        }
    ]
    store[_ENDPOINT_METRICS][execution_id] = endpoint_metrics


def get_execution_metrics(store: dict[str, Any], execution_id: str, window_seconds: int) -> dict:
    metrics = store[_METRICS].get(execution_id)
    if not metrics:
        # Return default metrics if none exist
        now = datetime.utcnow()
        return {
            "execution_id": execution_id,
            "timestamp": now,
            "current_virtual_users": 0,
            "target_virtual_users": 0,
            "requests_per_second": 0.0,
            "total_requests": 0,
            "response_time_p50_ms": 0.0,
            "response_time_p95_ms": 0.0,
            "response_time_p99_ms": 0.0,
            "error_rate_percent": 0.0,
            "status_2xx_count": 0,
            "status_3xx_count": 0,
            "status_4xx_count": 0,
            "status_5xx_count": 0,
            "time_series": []
        }
    
    # Update timestamp
    result = dict(metrics)
    result["timestamp"] = datetime.utcnow()
    
    # Filter time series based on window
    cutoff = datetime.utcnow() - timedelta(seconds=window_seconds)
    result["time_series"] = [
        ts for ts in result.get("time_series", [])
        if ts.get("timestamp", datetime.min) >= cutoff
    ]
    
    return result


def get_endpoint_metrics(store: dict[str, Any], execution_id: str) -> dict:
    endpoints = store[_ENDPOINT_METRICS].get(execution_id, [])
    return {"endpoints": endpoints}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    scenarios = list(store[_SCENARIOS].values())
    executions = list(store[_EXECUTIONS].values())
    
    total_scenarios = len(scenarios)
    total_executions = len(executions)
    
    # Count active (running) executions
    active_executions = sum(1 for e in executions if e.get("status") == "running")
    
    # Count executions today
    today = datetime.utcnow().date()
    executions_today = sum(
        1 for e in executions
        if e.get("started_at") and e["started_at"].date() == today
    )
    
    # Calculate average response time from metrics
    total_response_time = 0.0
    metrics_count = 0
    total_requests_today = 0
    
    for execution in executions:
        if execution.get("started_at") and execution["started_at"].date() == today:
            metrics = store[_METRICS].get(execution["id"])
            if metrics:
                total_response_time += metrics.get("response_time_p50_ms", 0)
                metrics_count += 1
                total_requests_today += metrics.get("total_requests", 0)
    
    avg_response_time = total_response_time / metrics_count if metrics_count > 0 else 0.0
    
    # Get recent executions (last 5)
    recent_executions = sorted(
        executions,
        key=lambda e: e.get("created_at") or datetime.min,
        reverse=True
    )[:5]
    
    # Ensure scenario_name is included
    for execution in recent_executions:
        if not execution.get("scenario_name"):
            scenario = store[_SCENARIOS].get(execution.get("scenario_id"))
            execution["scenario_name"] = scenario.get("name") if scenario else None
    
    return {
        "total_scenarios": total_scenarios,
        "total_executions": total_executions,
        "active_executions": active_executions,
        "executions_today": executions_today,
        "avg_response_time_ms": round(avg_response_time, 2),
        "total_requests_today": total_requests_today,
        "recent_executions": recent_executions
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_SCENARIOS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample scenarios
    scenario1_id = str(uuid.uuid4())
    scenario1 = {
        "id": scenario1_id,
        "name": "E-commerce Load Test",
        "description": "Load test for e-commerce checkout flow including product search, cart, and payment",
        "type": "jmeter",
        "status": "validated",
        "file_name": "ecommerce_checkout.jmx",
        "file_size": 45000,
        "s3_key": f"scenarios/{scenario1_id}/ecommerce_checkout.jmx",
        "endpoint_count": 12,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=5),
    }
    store[_SCENARIOS][scenario1_id] = scenario1
    _file_store[scenario1["s3_key"]] = b"<jmeterTestPlan></jmeterTestPlan>"
    
    scenario2_id = str(uuid.uuid4())
    scenario2 = {
        "id": scenario2_id,
        "name": "User Authentication API",
        "description": "Performance test for login, signup, and password reset endpoints",
        "type": "postman",
        "status": "validated",
        "file_name": "auth_api_collection.json",
        "file_size": 8500,
        "s3_key": f"scenarios/{scenario2_id}/auth_api_collection.json",
        "endpoint_count": 5,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3),
    }
    store[_SCENARIOS][scenario2_id] = scenario2
    _file_store[scenario2["s3_key"]] = b'{"item": []}'
    
    scenario3_id = str(uuid.uuid4())
    scenario3 = {
        "id": scenario3_id,
        "name": "Mobile App Backend Stress Test",
        "description": "HAR recording from mobile app traffic for stress testing",
        "type": "har",
        "status": "draft",
        "file_name": "mobile_traffic.har",
        "file_size": 125000,
        "s3_key": f"scenarios/{scenario3_id}/mobile_traffic.har",
        "endpoint_count": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store[_SCENARIOS][scenario3_id] = scenario3
    _file_store[scenario3["s3_key"]] = b'{"log": {"entries": []}}'
    
    scenario4_id = str(uuid.uuid4())
    scenario4 = {
        "id": scenario4_id,
        "name": "Payment Gateway Integration",
        "description": "Load test for payment processing including Stripe and PayPal integrations",
        "type": "jmeter",
        "status": "validated",
        "file_name": "payment_gateway.jmx",
        "file_size": 32000,
        "s3_key": f"scenarios/{scenario4_id}/payment_gateway.jmx",
        "endpoint_count": 8,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=12),
    }
    store[_SCENARIOS][scenario4_id] = scenario4
    _file_store[scenario4["s3_key"]] = b"<jmeterTestPlan></jmeterTestPlan>"
    
    # Create sample executions
    execution1_id = str(uuid.uuid4())
    execution1 = {
        "id": execution1_id,
        "scenario_id": scenario1_id,
        "scenario_name": scenario1["name"],
        "name": "Peak Load Simulation",
        "status": "completed",
        "virtual_users": 500,
        "load_profile": "step",
        "ramp_up_minutes": 5,
        "duration_minutes": 30,
        "agent_count": 5,
        "started_at": now - timedelta(days=3),
        "completed_at": now - timedelta(days=3) + timedelta(minutes=35),
        "error_message": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3) + timedelta(minutes=35),
    }
    store[_EXECUTIONS][execution1_id] = execution1
    _initialize_metrics(store, execution1_id, 500)
    
    execution2_id = str(uuid.uuid4())
    execution2 = {
        "id": execution2_id,
        "scenario_id": scenario2_id,
        "scenario_name": scenario2["name"],
        "name": "Baseline Performance Test",
        "status": "running",
        "virtual_users": 100,
        "load_profile": "constant",
        "ramp_up_minutes": 2,
        "duration_minutes": 15,
        "agent_count": 1,
        "started_at": now - timedelta(minutes=10),
        "completed_at": None,
        "error_message": None,
        "created_at": now - timedelta(minutes=10),
        "updated_at": now - timedelta(minutes=1),
    }
    store[_EXECUTIONS][execution2_id] = execution2
    _initialize_metrics(store, execution2_id, 100)
    
    execution3_id = str(uuid.uuid4())
    execution3 = {
        "id": execution3_id,
        "scenario_id": scenario1_id,
        "scenario_name": scenario1["name"],
        "name": "Spike Test - Flash Sale",
        "status": "failed",
        "virtual_users": 1000,
        "load_profile": "spike",
        "ramp_up_minutes": 1,
        "duration_minutes": 10,
        "agent_count": 10,
        "started_at": now - timedelta(days=1),
        "completed_at": now - timedelta(days=1) + timedelta(minutes=3),
        "error_message": "Target system became unresponsive after 3 minutes",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1) + timedelta(minutes=3),
    }
    store[_EXECUTIONS][execution3_id] = execution3
    _initialize_metrics(store, execution3_id, 1000)
    
    execution4_id = str(uuid.uuid4())
    execution4 = {
        "id": execution4_id,
        "scenario_id": scenario4_id,
        "scenario_name": scenario4["name"],
        "name": "Payment Processing Benchmark",
        "status": "completed",
        "virtual_users": 200,
        "load_profile": "constant",
        "ramp_up_minutes": 3,
        "duration_minutes": 20,
        "agent_count": 2,
        "started_at": now - timedelta(hours=6),
        "completed_at": now - timedelta(hours=6) + timedelta(minutes=23),
        "error_message": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6) + timedelta(minutes=23),
    }
    store[_EXECUTIONS][execution4_id] = execution4
    _initialize_metrics(store, execution4_id, 200)