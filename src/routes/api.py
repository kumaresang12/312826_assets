from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    WaveCreateRequest, WaveUpdateRequest, WaveResponse, WaveListResponse,
    ComponentCreateRequest, ComponentUpdateRequest, ComponentResponse, ComponentListResponse,
    TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteResponse, TestSuiteListResponse,
    TestRunResponse, TestRunListResponse,
    DefectCreateRequest, DefectUpdateRequest, DefectResponse, DefectListResponse,
    MetricCreateRequest, MetricResponse, MetricListResponse,
    DashboardSummaryResponse,
    TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberResponse, TeamMemberListResponse,
    RollbackCreateRequest, RollbackUpdateRequest, RollbackResponse, RollbackListResponse,
    BudgetItemCreateRequest, BudgetItemUpdateRequest, BudgetItemResponse, BudgetItemListResponse,
    BudgetSummaryResponse,
    ValidationGateCreateRequest, ValidationGateUpdateRequest, ValidationGateResponse, ValidationGateListResponse,
)

router = APIRouter()


# Wave Routes
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(store, status=status, page=page, page_size=page_size)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_wave(store, wave_id)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_wave(store, wave_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_wave(store, wave_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    wave_id: Optional[str] = Query(default=None),
    module: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store, wave_id=wave_id, module=module, status=status, complexity=complexity,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_component(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_component(store, component_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# TestSuite Routes
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    wave_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_suites(store, wave_id=wave_id, suite_type=type, status=status, page=page, page_size=page_size)


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_suite(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def get_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_suite(store, test_suite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.put("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def update_test_suite(
    test_suite_id: str,
    body: TestSuiteUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_suite(store, test_suite_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.delete("/test-suites/{test_suite_id}", status_code=204)
def delete_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_test_suite(store, test_suite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


@router.post("/test-suites/{test_suite_id}/run", response_model=TestRunResponse, status_code=201)
def run_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.run_test_suite(store, test_suite_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# TestRun Routes
@router.get("/test-runs", response_model=TestRunListResponse)
def list_test_runs(
    test_suite_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_runs(store, test_suite_id=test_suite_id, status=status, page=page, page_size=page_size)


@router.get("/test-runs/{test_run_id}", response_model=TestRunResponse)
def get_test_run(
    test_run_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_run(store, test_run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


# Defect Routes
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    component_id: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store, component_id=component_id, wave_id=wave_id, severity=severity, status=status,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect(store, defect_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Metric Routes
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    wave_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_metrics(
        store, wave_id=wave_id, metric_type=metric_type, from_date=from_date, to_date=to_date,
        page=page, page_size=page_size
    )


@router.post("/metrics", response_model=MetricResponse, status_code=201)
def create_metric(
    body: MetricCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_metric(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/metrics/{metric_id}", response_model=MetricResponse)
def get_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_metric(store, metric_id)
    if not result:
        raise HTTPException(status_code=404, detail="Metric not found")
    return result


@router.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_metric(store, metric_id)
    if not result:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)


# TeamMember Routes
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    role: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(store, role=role, search=search, page=page, page_size=page_size)


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def get_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_member(store, team_member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def update_team_member(
    team_member_id: str,
    body: TeamMemberUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_team_member(store, team_member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/team-members/{team_member_id}", status_code=204)
def delete_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_team_member(store, team_member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Rollback Routes
@router.get("/rollbacks", response_model=RollbackListResponse)
def list_rollbacks(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_rollbacks(store, wave_id=wave_id, status=status, page=page, page_size=page_size)


@router.post("/rollbacks", response_model=RollbackResponse, status_code=201)
def create_rollback(
    body: RollbackCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_rollback(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/rollbacks/{rollback_id}", response_model=RollbackResponse)
def get_rollback(
    rollback_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_rollback(store, rollback_id)
    if not result:
        raise HTTPException(status_code=404, detail="Rollback not found")
    return result


@router.put("/rollbacks/{rollback_id}", response_model=RollbackResponse)
def update_rollback(
    rollback_id: str,
    body: RollbackUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_rollback(store, rollback_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Rollback not found")
    return result


# BudgetItem Routes
@router.get("/budget-items", response_model=BudgetItemListResponse)
def list_budget_items(
    wave_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_budget_items(store, wave_id=wave_id, category=category, page=page, page_size=page_size)


@router.post("/budget-items", response_model=BudgetItemResponse, status_code=201)
def create_budget_item(
    body: BudgetItemCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_budget_item(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/budget-items/{budget_item_id}", response_model=BudgetItemResponse)
def get_budget_item(
    budget_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_budget_item(store, budget_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Budget item not found")
    return result


@router.put("/budget-items/{budget_item_id}", response_model=BudgetItemResponse)
def update_budget_item(
    budget_item_id: str,
    body: BudgetItemUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_budget_item(store, budget_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Budget item not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/budget-items/{budget_item_id}", status_code=204)
def delete_budget_item(
    budget_item_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_budget_item(store, budget_item_id)
    if not result:
        raise HTTPException(status_code=404, detail="Budget item not found")
    return None


@router.get("/budget/summary", response_model=BudgetSummaryResponse)
def get_budget_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_budget_summary(store)


# ValidationGate Routes
@router.get("/validation-gates", response_model=ValidationGateListResponse)
def list_validation_gates(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validation_gates(store, wave_id=wave_id, status=status, page=page, page_size=page_size)


@router.post("/validation-gates", response_model=ValidationGateResponse, status_code=201)
def create_validation_gate(
    body: ValidationGateCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_validation_gate(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/validation-gates/{validation_gate_id}", response_model=ValidationGateResponse)
def get_validation_gate(
    validation_gate_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_gate(store, validation_gate_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation gate not found")
    return result


@router.put("/validation-gates/{validation_gate_id}", response_model=ValidationGateResponse)
def update_validation_gate(
    validation_gate_id: str,
    body: ValidationGateUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation_gate(store, validation_gate_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation gate not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/validation-gates/{validation_gate_id}/evaluate", response_model=ValidationGateResponse)
def evaluate_validation_gate(
    validation_gate_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.evaluate_validation_gate(store, validation_gate_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result