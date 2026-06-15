from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreateRequest, WaveUpdateRequest, WaveResponse,
    ComponentCreateRequest, ComponentUpdateRequest, ComponentResponse, ComponentListResponse,
    QualityGateCreateRequest, QualityGateUpdateRequest, QualityGateResponse, QualityGateListResponse,
    TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberResponse, TeamMemberListResponse,
    DefectCreateRequest, DefectUpdateRequest, DefectResponse, DefectListResponse,
    PerformanceMetricCreateRequest, PerformanceMetricResponse, PerformanceMetricListResponse,
    TestResultCreateRequest, TestResultResponse, TestResultListResponse,
    RollbackCreateRequest, RollbackUpdateRequest, RollbackResponse, RollbackListResponse,
    BudgetAllocationCreateRequest, BudgetAllocationUpdateRequest, BudgetAllocationResponse, BudgetAllocationListResponse,
    EscalationCreateRequest, EscalationUpdateRequest, EscalationResponse, EscalationListResponse,
    DashboardSummaryResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Dashboard
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


# Waves
@router.get("/waves")
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(store, status=status, sort_by=sort_by, order=order)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(body: WaveCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_wave(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_wave(store, wave_id)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(wave_id: str, body: WaveUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_wave(store, wave_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_wave(store, wave_id):
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Components
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None, max_length=100),
    wave_id: Optional[str] = Query(default=None),
    module: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store, search=search, wave_id=wave_id, module=module, status=status,
        complexity=complexity, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(body: ComponentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_component(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(component_id: str, body: ComponentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_component(store, component_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_component(store, component_id):
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Quality Gates
@router.get("/quality-gates", response_model=QualityGateListResponse)
def list_quality_gates(
    wave_id: Optional[str] = Query(default=None),
    gate_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_gates(
        store, wave_id=wave_id, gate_type=gate_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/quality-gates", response_model=QualityGateResponse, status_code=201)
def create_quality_gate(body: QualityGateCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_quality_gate(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/quality-gates/{quality_gate_id}", response_model=QualityGateResponse)
def get_quality_gate(quality_gate_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_quality_gate(store, quality_gate_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.put("/quality-gates/{quality_gate_id}", response_model=QualityGateResponse)
def update_quality_gate(quality_gate_id: str, body: QualityGateUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_quality_gate(store, quality_gate_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/quality-gates/{quality_gate_id}", status_code=204)
def delete_quality_gate(quality_gate_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_quality_gate(store, quality_gate_id):
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return None


# Team Members
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store, search=search, role=role, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team_member(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def get_team_member(team_member_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_member(store, team_member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def update_team_member(team_member_id: str, body: TeamMemberUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team_member(store, team_member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/team-members/{team_member_id}", status_code=204)
def delete_team_member(team_member_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_team_member(store, team_member_id):
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Defects
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None, max_length=100),
    component_id: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store, search=search, component_id=component_id, wave_id=wave_id,
        severity=severity, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_defect(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(defect_id: str, body: DefectUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_defect(store, defect_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_defect(store, defect_id):
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Performance Metrics
@router.get("/performance-metrics", response_model=PerformanceMetricListResponse)
def list_performance_metrics(
    wave_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_performance_metrics(
        store, wave_id=wave_id, metric_type=metric_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/performance-metrics", response_model=PerformanceMetricResponse, status_code=201)
def create_performance_metric(body: PerformanceMetricCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_performance_metric(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/performance-metrics/{metric_id}", response_model=PerformanceMetricResponse)
def get_performance_metric(metric_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_performance_metric(store, metric_id)
    if not result:
        raise HTTPException(status_code=404, detail="Performance metric not found")
    return result


@router.delete("/performance-metrics/{metric_id}", status_code=204)
def delete_performance_metric(metric_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_performance_metric(store, metric_id):
        raise HTTPException(status_code=404, detail="Performance metric not found")
    return None


# Test Results
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    wave_id: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_results(
        store, wave_id=wave_id, component_id=component_id, test_type=test_type,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(body: TestResultCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_test_result(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(test_result_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(test_result_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_test_result(store, test_result_id):
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Rollbacks
@router.get("/rollbacks", response_model=RollbackListResponse)
def list_rollbacks(
    wave_id: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="initiated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_rollbacks(
        store, wave_id=wave_id, component_id=component_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/rollbacks", response_model=RollbackResponse, status_code=201)
def create_rollback(body: RollbackCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_rollback(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/rollbacks/{rollback_id}", response_model=RollbackResponse)
def get_rollback(rollback_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_rollback(store, rollback_id)
    if not result:
        raise HTTPException(status_code=404, detail="Rollback not found")
    return result


@router.put("/rollbacks/{rollback_id}", response_model=RollbackResponse)
def update_rollback(rollback_id: str, body: RollbackUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_rollback(store, rollback_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Rollback not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Budget Allocations
@router.get("/budget-allocations", response_model=BudgetAllocationListResponse)
def list_budget_allocations(
    wave_id: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_budget_allocations(
        store, wave_id=wave_id, category=category,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/budget-allocations", response_model=BudgetAllocationResponse, status_code=201)
def create_budget_allocation(body: BudgetAllocationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_budget_allocation(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/budget-allocations/{allocation_id}", response_model=BudgetAllocationResponse)
def get_budget_allocation(allocation_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_budget_allocation(store, allocation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Budget allocation not found")
    return result


@router.put("/budget-allocations/{allocation_id}", response_model=BudgetAllocationResponse)
def update_budget_allocation(allocation_id: str, body: BudgetAllocationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_budget_allocation(store, allocation_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Budget allocation not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/budget-allocations/{allocation_id}", status_code=204)
def delete_budget_allocation(allocation_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_budget_allocation(store, allocation_id):
        raise HTTPException(status_code=404, detail="Budget allocation not found")
    return None


# Escalations
@router.get("/escalations", response_model=EscalationListResponse)
def list_escalations(
    wave_id: Optional[str] = Query(default=None),
    escalation_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_escalations(
        store, wave_id=wave_id, escalation_type=escalation_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/escalations", response_model=EscalationResponse, status_code=201)
def create_escalation(body: EscalationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_escalation(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/escalations/{escalation_id}", response_model=EscalationResponse)
def get_escalation(escalation_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_escalation(store, escalation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return result


@router.put("/escalations/{escalation_id}", response_model=EscalationResponse)
def update_escalation(escalation_id: str, body: EscalationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_escalation(store, escalation_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Escalation not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/escalations/{escalation_id}", status_code=204)
def delete_escalation(escalation_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_escalation(store, escalation_id):
        raise HTTPException(status_code=404, detail="Escalation not found")
    return None