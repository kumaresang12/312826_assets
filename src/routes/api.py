from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional

from src.database import get_store
from src.schemas import (
    DashboardSummaryResponse, VelocityResponse,
    WaveCreateRequest, WaveUpdateRequest, WaveResponse,
    ApplicationCreateRequest, ApplicationUpdateRequest, ApplicationResponse, ApplicationListResponse,
    ComponentCreateRequest, ComponentUpdateRequest, ComponentResponse, ComponentListResponse,
    MigrationStartRequest, MigrationTaskResponse,
    FeatureFlagCreateRequest, FeatureFlagUpdateRequest, FeatureFlagResponse, FeatureFlagListResponse,
    RolloutUpdateRequest,
    TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteResponse, TestSuiteListResponse,
    TestRunResponse, TestRunListResponse,
    DependencyCreateRequest, DependencyUpdateRequest, DependencyResponse, DependencyListResponse,
    TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamMemberResponse, TeamMemberListResponse,
    TrainingModuleCreateRequest, TrainingModuleUpdateRequest, TrainingModuleResponse,
    TrainingProgressCreateRequest, TrainingProgressUpdateRequest, TrainingProgressResponse, TrainingProgressListResponse,
    QualityGateCreateRequest, QualityGateUpdateRequest, QualityGateResponse,
    QualityCheckRunRequest, QualityCheckResponse, QualityCheckListResponse,
    MigrationTaskCreateRequest, MigrationTaskUpdateRequest, MigrationTaskListResponse,
    TaskStatusUpdateRequest,
    DecommissionRecordCreateRequest, DecommissionRecordUpdateRequest, DecommissionRecordResponse,
    DecommissionRecordListResponse, RollbackRequest,
)
from src.services import core

router = APIRouter()


# Dashboard endpoints
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/velocity", response_model=VelocityResponse)
def get_migration_velocity(
    period: str = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_velocity(store, period)


# Wave endpoints
@router.get("/waves", response_model=List[WaveResponse])
def get_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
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
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_wave(store, wave_id):
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def get_applications(
    search: Optional[str] = Query(default=None, max_length=100),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(store, search=search, wave_id=wave_id, status=status,
                                  priority=priority, sort_by=sort_by, order=order,
                                  page=page, page_size=page_size)


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(body: ApplicationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_application(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(application_id: str, body: ApplicationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_application(store, application_id)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    if not result.get("success"):
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def get_components(
    search: Optional[str] = Query(default=None, max_length=100),
    application_id: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(store, search=search, application_id=application_id,
                                framework=framework, status=status, component_type=component_type,
                                sort_by=sort_by, order=order, page=page, page_size=page_size)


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
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_component(store, component_id)
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    if not result.get("success"):
        raise HTTPException(status_code=404, detail="Component not found")
    return None


@router.post("/components/{component_id}/migrate", response_model=MigrationTaskResponse, status_code=201)
def start_component_migration(component_id: str, body: MigrationStartRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.start_component_migration(store, component_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Feature Flag endpoints
@router.get("/feature-flags", response_model=FeatureFlagListResponse)
def get_feature_flags(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_feature_flags(store, search=search, status=status, component_id=component_id,
                                   sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/feature-flags", response_model=FeatureFlagResponse, status_code=201)
def create_feature_flag(body: FeatureFlagCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_feature_flag(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def get_feature_flag(flag_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_feature_flag(store, flag_id)
    if not result:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


@router.put("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def update_feature_flag(flag_id: str, body: FeatureFlagUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_feature_flag(store, flag_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


@router.delete("/feature-flags/{flag_id}", status_code=204)
def delete_feature_flag(flag_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_feature_flag(store, flag_id):
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return None


@router.patch("/feature-flags/{flag_id}/rollout", response_model=FeatureFlagResponse)
def update_flag_rollout(flag_id: str, body: RolloutUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_flag_rollout(store, flag_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


# Test Suite endpoints
@router.get("/test-suites", response_model=TestSuiteListResponse)
def get_test_suites(
    search: Optional[str] = Query(default=None, max_length=100),
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_run_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_suites(store, search=search, component_id=component_id, status=status,
                                 sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(body: TestSuiteCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_test_suite(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/test-suites/{suite_id}", response_model=TestSuiteResponse)
def get_test_suite(suite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_suite(store, suite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.put("/test-suites/{suite_id}", response_model=TestSuiteResponse)
def update_test_suite(suite_id: str, body: TestSuiteUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_test_suite(store, suite_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.delete("/test-suites/{suite_id}", status_code=204)
def delete_test_suite(suite_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_test_suite(store, suite_id):
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


@router.post("/test-suites/{suite_id}/run", response_model=TestRunResponse, status_code=201)
def run_test_suite(suite_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.run_test_suite(store, suite_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# Test Run endpoints
@router.get("/test-runs", response_model=TestRunListResponse)
def get_test_runs(
    suite_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_runs(store, suite_id=suite_id, status=status, sort_by=sort_by,
                               order=order, page=page, page_size=page_size)


@router.get("/test-runs/{run_id}", response_model=TestRunResponse)
def get_test_run(run_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_run(store, run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


# Dependency endpoints
@router.get("/dependencies", response_model=DependencyListResponse)
def get_dependencies(
    component_id: Optional[str] = Query(default=None),
    dependency_type: Optional[str] = Query(default=None),
    is_blocking: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dependencies(store, component_id=component_id, dependency_type=dependency_type,
                                  is_blocking=is_blocking, page=page, page_size=page_size)


@router.post("/dependencies", response_model=DependencyResponse, status_code=201)
def create_dependency(body: DependencyCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_dependency(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/dependencies/{dependency_id}", response_model=DependencyResponse)
def get_dependency(dependency_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_dependency(store, dependency_id)
    if not result:
        raise HTTPException(status_code=404, detail="Dependency not found")
    return result


@router.put("/dependencies/{dependency_id}", response_model=DependencyResponse)
def update_dependency(dependency_id: str, body: DependencyUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_dependency(store, dependency_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Dependency not found")
    return result


@router.delete("/dependencies/{dependency_id}", status_code=204)
def delete_dependency(dependency_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_dependency(store, dependency_id):
        raise HTTPException(status_code=404, detail="Dependency not found")
    return None


# Team Member endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def get_team_members(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    react_skill_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(store, search=search, role=role, react_skill_level=react_skill_level,
                                  sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team_member(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_member(store, member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(member_id: str, body: TeamMemberUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team_member(store, member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_team_member(store, member_id):
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Training Module endpoints
@router.get("/training-modules", response_model=List[TrainingModuleResponse])
def get_training_modules(
    search: Optional[str] = Query(default=None, max_length=100),
    skill_level: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="order_index"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_modules(store, search=search, skill_level=skill_level,
                                      category=category, sort_by=sort_by, order=order)


@router.post("/training-modules", response_model=TrainingModuleResponse, status_code=201)
def create_training_module(body: TrainingModuleCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_training_module(store, body)


@router.get("/training-modules/{module_id}", response_model=TrainingModuleResponse)
def get_training_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_training_module(store, module_id)
    if not result:
        raise HTTPException(status_code=404, detail="Training module not found")
    return result


@router.put("/training-modules/{module_id}", response_model=TrainingModuleResponse)
def update_training_module(module_id: str, body: TrainingModuleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_training_module(store, module_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Training module not found")
    return result


@router.delete("/training-modules/{module_id}", status_code=204)
def delete_training_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_training_module(store, module_id):
        raise HTTPException(status_code=404, detail="Training module not found")
    return None


# Training Progress endpoints
@router.get("/training-progress", response_model=TrainingProgressListResponse)
def get_training_progress(
    member_id: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_training_progress_list(store, member_id=member_id, module_id=module_id,
                                            status=status, page=page, page_size=page_size)


@router.post("/training-progress", response_model=TrainingProgressResponse, status_code=201)
def create_training_progress(body: TrainingProgressCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_training_progress(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/training-progress/{progress_id}", response_model=TrainingProgressResponse)
def get_training_progress_detail(progress_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_training_progress_detail(store, progress_id)
    if not result:
        raise HTTPException(status_code=404, detail="Training progress not found")
    return result


@router.put("/training-progress/{progress_id}", response_model=TrainingProgressResponse)
def update_training_progress(progress_id: str, body: TrainingProgressUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_training_progress(store, progress_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Training progress not found")
    return result


# Quality Gate endpoints
@router.get("/quality-gates", response_model=List[QualityGateResponse])
def get_quality_gates(
    wave_id: Optional[str] = Query(default=None),
    gate_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_gates(store, wave_id=wave_id, gate_type=gate_type)


@router.post("/quality-gates", response_model=QualityGateResponse, status_code=201)
def create_quality_gate(body: QualityGateCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_quality_gate(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/quality-gates/{gate_id}", response_model=QualityGateResponse)
def get_quality_gate(gate_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_quality_gate(store, gate_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.put("/quality-gates/{gate_id}", response_model=QualityGateResponse)
def update_quality_gate(gate_id: str, body: QualityGateUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_quality_gate(store, gate_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.delete("/quality-gates/{gate_id}", status_code=204)
def delete_quality_gate(gate_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_quality_gate(store, gate_id):
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return None


# Quality Check endpoints
@router.get("/quality-checks", response_model=QualityCheckListResponse)
def get_quality_checks(
    gate_id: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="checked_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_checks(store, gate_id=gate_id, component_id=component_id,
                                    passed=passed, sort_by=sort_by, order=order,
                                    page=page, page_size=page_size)


@router.post("/quality-checks", response_model=QualityCheckResponse, status_code=201)
def run_quality_check(body: QualityCheckRunRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.run_quality_check(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/quality-checks/{check_id}", response_model=QualityCheckResponse)
def get_quality_check(check_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_quality_check(store, check_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return result


# Migration Task endpoints
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def get_migration_tasks(
    wave_id: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_tasks(store, wave_id=wave_id, component_id=component_id,
                                     assignee_id=assignee_id, status=status, priority=priority,
                                     sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(body: MigrationTaskCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_migration_task(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_migration_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(task_id: str, body: MigrationTaskUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_migration_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_migration_task(store, task_id):
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


@router.patch("/migration-tasks/{task_id}/status", response_model=MigrationTaskResponse)
def update_task_status(task_id: str, body: TaskStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task_status(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


# Decommission Record endpoints
@router.get("/decommission-records", response_model=DecommissionRecordListResponse)
def get_decommission_records(
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_decommission_records(store, component_id=component_id, status=status,
                                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/decommission-records", response_model=DecommissionRecordResponse, status_code=201)
def create_decommission_record(body: DecommissionRecordCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_decommission_record(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/decommission-records/{record_id}", response_model=DecommissionRecordResponse)
def get_decommission_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_decommission_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Decommission record not found")
    return result


@router.put("/decommission-records/{record_id}", response_model=DecommissionRecordResponse)
def update_decommission_record(record_id: str, body: DecommissionRecordUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_decommission_record(store, record_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Decommission record not found")
    return result


@router.post("/decommission-records/{record_id}/execute", response_model=DecommissionRecordResponse)
def execute_decommission(record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.execute_decommission(store, record_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/decommission-records/{record_id}/rollback", response_model=DecommissionRecordResponse)
def rollback_decommission(record_id: str, body: RollbackRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.rollback_decommission(store, record_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result