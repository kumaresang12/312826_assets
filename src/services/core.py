import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ForecastCreate, ForecastUpdate,
    ForecastVersionCreate, ForecastVersionUpdate,
    TestCaseCreate, TestCaseUpdate, TestExecutionCreate
)
from src.database import get_store

FORECASTS = "forecasts"
FORECAST_VERSIONS = "forecast_versions"
TEST_CASES = "test_cases"


def _next_forecast_number(store: dict[str, Any]) -> str:
    count = len(store[FORECASTS])
    return f"FC-{count + 1:03d}"


def _next_test_case_number(store: dict[str, Any]) -> str:
    count = len(store[TEST_CASES])
    return f"TC-{count + 1:03d}"


def _next_version_number(store: dict[str, Any], forecast_id: str) -> int:
    versions = [v for v in store[FORECAST_VERSIONS].values() if v.get("forecast_id") == forecast_id]
    if not versions:
        return 1
    return max(v.get("version_number", 0) for v in versions) + 1


def _compute_version_count(store: dict[str, Any], forecast_id: str) -> int:
    return sum(1 for v in store[FORECAST_VERSIONS].values() if v.get("forecast_id") == forecast_id)


def _compute_variance(predicted_value: float, target_value: float) -> tuple[float, float]:
    variance = predicted_value - target_value
    if target_value != 0:
        variance_percentage = ((predicted_value - target_value) / target_value) * 100
    else:
        variance_percentage = 0.0
    return round(variance, 2), round(variance_percentage, 2)


def _get_forecast_name(store: dict[str, Any], forecast_id: Optional[str]) -> Optional[str]:
    if not forecast_id:
        return None
    forecast = store[FORECASTS].get(forecast_id)
    return forecast.get("name") if forecast else None


# Forecast CRUD
def create_forecast(store: dict[str, Any], data: ForecastCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "forecast_number": _next_forecast_number(store),
        **data.model_dump(),
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    store[FORECASTS][record_id] = record
    return {**record, "version_count": 0}


def get_forecast(store: dict[str, Any], forecast_id: str) -> Optional[dict]:
    record = store[FORECASTS].get(forecast_id)
    if not record:
        return None
    return {**record, "version_count": _compute_version_count(store, forecast_id)}


def get_forecasts(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    business_unit: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[FORECASTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if business_unit:
        items = [i for i in items if i.get("business_unit") == business_unit]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    response_items = [{**item, "version_count": _compute_version_count(store, item["id"])} for item in paginated]

    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_forecast(store: dict[str, Any], forecast_id: str, data: ForecastUpdate) -> Optional[dict]:
    record = store[FORECASTS].get(forecast_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "forecast_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "version_count": _compute_version_count(store, forecast_id)}


def delete_forecast(store: dict[str, Any], forecast_id: str) -> bool:
    if forecast_id not in store[FORECASTS]:
        return False
    del store[FORECASTS][forecast_id]
    versions_to_delete = [vid for vid, v in store[FORECAST_VERSIONS].items() if v.get("forecast_id") == forecast_id]
    for vid in versions_to_delete:
        del store[FORECAST_VERSIONS][vid]
    return True


# ForecastVersion CRUD
def create_forecast_version(store: dict[str, Any], forecast_id: str, data: ForecastVersionCreate) -> dict:
    forecast = store[FORECASTS].get(forecast_id)
    target_value = forecast.get("target_value", 0)
    variance, variance_percentage = _compute_variance(data.predicted_value, target_value)

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "forecast_id": forecast_id,
        "version_number": _next_version_number(store, forecast_id),
        **data.model_dump(),
        "variance": variance,
        "variance_percentage": variance_percentage,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[FORECAST_VERSIONS][record_id] = record
    return record


def get_forecast_version(store: dict[str, Any], version_id: str) -> Optional[dict]:
    record = store[FORECAST_VERSIONS].get(version_id)
    if not record:
        return None
    forecast = store[FORECASTS].get(record.get("forecast_id"))
    target_value = forecast.get("target_value", 0) if forecast else 0
    variance, variance_percentage = _compute_variance(record.get("predicted_value", 0), target_value)
    return {**record, "variance": variance, "variance_percentage": variance_percentage}


def get_forecast_versions(
    store: dict[str, Any],
    forecast_id: str,
    page: int = 1,
    page_size: int = 20
) -> dict:
    forecast = store[FORECASTS].get(forecast_id)
    target_value = forecast.get("target_value", 0) if forecast else 0

    items = [v for v in store[FORECAST_VERSIONS].values() if v.get("forecast_id") == forecast_id]
    items.sort(key=lambda i: i.get("version_number", 0), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    response_items = []
    for item in paginated:
        variance, variance_percentage = _compute_variance(item.get("predicted_value", 0), target_value)
        response_items.append({**item, "variance": variance, "variance_percentage": variance_percentage})

    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_forecast_version(store: dict[str, Any], version_id: str, data: ForecastVersionUpdate) -> Optional[dict]:
    record = store[FORECAST_VERSIONS].get(version_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["version_number", "forecast_id"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()

    forecast = store[FORECASTS].get(record.get("forecast_id"))
    target_value = forecast.get("target_value", 0) if forecast else 0
    variance, variance_percentage = _compute_variance(record.get("predicted_value", 0), target_value)
    return {**record, "variance": variance, "variance_percentage": variance_percentage}


def delete_forecast_version(store: dict[str, Any], version_id: str) -> bool:
    if version_id not in store[FORECAST_VERSIONS]:
        return False
    del store[FORECAST_VERSIONS][version_id]
    return True


# TestCase CRUD
def create_test_case(store: dict[str, Any], data: TestCaseCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_case_number": _next_test_case_number(store),
        **data.model_dump(),
        "status": "pending",
        "last_executed_at": None,
        "execution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_CASES][record_id] = record
    return {**record, "forecast_name": _get_forecast_name(store, record.get("forecast_id"))}


def get_test_case(store: dict[str, Any], test_case_id: str) -> Optional[dict]:
    record = store[TEST_CASES].get(test_case_id)
    if not record:
        return None
    return {**record, "forecast_name": _get_forecast_name(store, record.get("forecast_id"))}


def get_test_cases(
    store: dict[str, Any],
    search: str = None,
    test_type: str = None,
    status: str = None,
    forecast_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_CASES].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if forecast_id:
        items = [i for i in items if i.get("forecast_id") == forecast_id]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    response_items = [{**item, "forecast_name": _get_forecast_name(store, item.get("forecast_id"))} for item in paginated]

    return {
        "items": response_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_case(store: dict[str, Any], test_case_id: str, data: TestCaseUpdate) -> Optional[dict]:
    record = store[TEST_CASES].get(test_case_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "test_case_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "forecast_name": _get_forecast_name(store, record.get("forecast_id"))}


def delete_test_case(store: dict[str, Any], test_case_id: str) -> bool:
    if test_case_id not in store[TEST_CASES]:
        return False
    del store[TEST_CASES][test_case_id]
    return True


def execute_test_case(store: dict[str, Any], test_case_id: str, data: TestExecutionCreate) -> Optional[dict]:
    record = store[TEST_CASES].get(test_case_id)
    if not record:
        return None
    record["status"] = data.status
    record["last_executed_at"] = datetime.utcnow()
    if data.execution_notes is not None:
        record["execution_notes"] = data.execution_notes
    record["updated_at"] = datetime.utcnow()
    return {**record, "forecast_name": _get_forecast_name(store, record.get("forecast_id"))}


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    forecasts = list(store[FORECASTS].values())
    test_cases = list(store[TEST_CASES].values())

    total_forecasts = len(forecasts)
    forecasts_by_status = {"draft": 0, "in_review": 0, "approved": 0, "archived": 0}
    for f in forecasts:
        status = f.get("status", "draft")
        if status in forecasts_by_status:
            forecasts_by_status[status] += 1

    total_test_cases = len(test_cases)
    test_cases_by_status = {"pending": 0, "in_progress": 0, "passed": 0, "failed": 0}
    for tc in test_cases:
        status = tc.get("status", "pending")
        if status in test_cases_by_status:
            test_cases_by_status[status] += 1

    passed = test_cases_by_status["passed"]
    failed = test_cases_by_status["failed"]
    if passed + failed > 0:
        test_pass_rate = round((passed / (passed + failed)) * 100, 2)
    else:
        test_pass_rate = 0.0

    sorted_forecasts = sorted(forecasts, key=lambda f: f.get("created_at", datetime.min), reverse=True)[:5]
    recent_forecasts = [{**f, "version_count": _compute_version_count(store, f["id"])} for f in sorted_forecasts]

    return {
        "total_forecasts": total_forecasts,
        "forecasts_by_status": forecasts_by_status,
        "total_test_cases": total_test_cases,
        "test_cases_by_status": test_cases_by_status,
        "test_pass_rate": test_pass_rate,
        "recent_forecasts": recent_forecasts
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[FORECASTS]:
        return

    today = date.today()

    # Create forecasts
    forecast1_data = ForecastCreate(
        name="Q4 2024 Revenue Forecast",
        description="Annual revenue projection for Q4 2024 including holiday season",
        business_unit="Sales",
        forecast_date=today + timedelta(days=90),
        target_value=1500000.00,
        currency="USD"
    )
    forecast1 = create_forecast(store, forecast1_data)

    forecast2_data = ForecastCreate(
        name="EMEA Market Expansion",
        description="Projected growth in European markets for next fiscal year",
        business_unit="International",
        forecast_date=today + timedelta(days=180),
        target_value=2500000.00,
        currency="EUR"
    )
    forecast2 = create_forecast(store, forecast2_data)

    forecast3_data = ForecastCreate(
        name="Product Launch Sales Forecast",
        description="Expected sales from new product line launch",
        business_unit="Product",
        forecast_date=today + timedelta(days=60),
        target_value=800000.00,
        currency="USD"
    )
    forecast3 = create_forecast(store, forecast3_data)
    store[FORECASTS][forecast3["id"]]["status"] = "in_review"

    forecast4_data = ForecastCreate(
        name="Annual Budget Planning",
        description="Company-wide budget allocation forecast",
        business_unit="Finance",
        forecast_date=today + timedelta(days=120),
        target_value=5000000.00,
        currency="USD"
    )
    forecast4 = create_forecast(store, forecast4_data)
    store[FORECASTS][forecast4["id"]]["status"] = "approved"

    # Create forecast versions
    version1_data = ForecastVersionCreate(
        predicted_value=1450000.00,
        assumptions="Based on historical Q4 trends and current pipeline",
        methodology="Linear regression with seasonal adjustment",
        confidence_level=85
    )
    create_forecast_version(store, forecast1["id"], version1_data)

    version2_data = ForecastVersionCreate(
        predicted_value=1520000.00,
        assumptions="Updated with new enterprise deals in pipeline",
        methodology="Bottom-up sales forecasting",
        confidence_level=90
    )
    create_forecast_version(store, forecast1["id"], version2_data)

    version3_data = ForecastVersionCreate(
        predicted_value=2300000.00,
        assumptions="Conservative estimate accounting for currency fluctuations",
        methodology="Market analysis and competitive benchmarking",
        confidence_level=75
    )
    create_forecast_version(store, forecast2["id"], version3_data)

    version4_data = ForecastVersionCreate(
        predicted_value=850000.00,
        assumptions="Based on pre-order data and marketing campaign reach",
        methodology="Demand forecasting with marketing attribution",
        confidence_level=80
    )
    create_forecast_version(store, forecast3["id"], version4_data)

    # Create test cases
    test1_data = TestCaseCreate(
        name="Revenue Calculation Accuracy",
        test_type="functional",
        description="Verify that revenue calculations match expected values based on input parameters",
        expected_result="All revenue calculations should be within 0.01% of expected values",
        forecast_id=forecast1["id"],
        priority="high"
    )
    tc1 = create_test_case(store, test1_data)

    test2_data = TestCaseCreate(
        name="Currency Conversion Validation",
        test_type="technical",
        description="Ensure currency conversion rates are applied correctly across all forecasts",
        expected_result="Converted values should match external API rates within tolerance",
        forecast_id=forecast2["id"],
        priority="critical"
    )
    tc2 = create_test_case(store, test2_data)
    store[TEST_CASES][tc2["id"]]["status"] = "passed"
    store[TEST_CASES][tc2["id"]]["last_executed_at"] = datetime.utcnow()
    store[TEST_CASES][tc2["id"]]["execution_notes"] = "All currency conversions validated successfully"

    test3_data = TestCaseCreate(
        name="Data Access Security",
        test_type="security",
        description="Verify that forecast data is only accessible by authorized users",
        expected_result="Unauthorized access attempts should be blocked and logged",
        forecast_id=None,
        priority="critical"
    )
    tc3 = create_test_case(store, test3_data)
    store[TEST_CASES][tc3["id"]]["status"] = "in_progress"

    test4_data = TestCaseCreate(
        name="User Acceptance - Dashboard",
        test_type="acceptance",
        description="Validate that dashboard displays correct summary statistics",
        expected_result="Dashboard should show accurate counts and percentages",
        forecast_id=None,
        priority="medium"
    )
    tc4 = create_test_case(store, test4_data)
    store[TEST_CASES][tc4["id"]]["status"] = "failed"
    store[TEST_CASES][tc4["id"]]["last_executed_at"] = datetime.utcnow()
    store[TEST_CASES][tc4["id"]]["execution_notes"] = "Chart rendering issue on mobile devices"

    test5_data = TestCaseCreate(
        name="Variance Calculation Test",
        test_type="functional",
        description="Test variance and variance percentage calculations for forecast versions",
        expected_result="Variance should equal predicted - target, percentage should be calculated correctly",
        forecast_id=forecast1["id"],
        priority="high"
    )
    create_test_case(store, test5_data)