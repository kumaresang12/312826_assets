from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TestCaseCreate,
    TestCaseUpdate,
    TestCaseResponse,
    TestCaseListResponse,
    PageObjectCreate,
    PageObjectUpdate,
    PageObjectResponse,
    PageObjectListResponse,
    LocatorCreate,
    LocatorUpdate,
    LocatorResponse,
    LocatorListResponse,
    TestExecutionCreate,
    TestExecutionResponse,
    TestExecutionListResponse,
    ParityValidationCreate,
    ParityValidationResponse,
    ParityValidationListResponse,
    DefectCreate,
    DefectUpdate,
    DefectResponse,
    DefectListResponse,
    MilestoneCreate,
    MilestoneUpdate,
    MilestoneResponse,
    MilestoneListResponse,
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberResponse,
    TeamMemberListResponse,
    MigrationStats,
    ParitySummary,
    DefectSummary,
    ParityReport,
    ExecutionPerformanceReport,
    ReportExportRequest,
    ReportExportResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# TestCase Endpoints
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_cases(
        store,
        search=search,
        category=category,
        migration_status=migration_status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseCreate, store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_case(store, body)


@router.get("/test-cases/{id}", response_model=TestCaseResponse)
def get_test_case(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_case(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{id}", response_model=TestCaseResponse)
def update_test_case(
    id: str, body: TestCaseUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_case(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.delete("/test-cases/{id}", status_code=204)
def delete_test_case(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_test_case(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# PageObject Endpoints
@router.get("/page-objects", response_model=PageObjectListResponse)
def list_page_objects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_page_objects(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/page-objects", response_model=PageObjectResponse, status_code=201)
def create_page_object(
    body: PageObjectCreate, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_page_object(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/page-objects/{id}", response_model=PageObjectResponse)
def get_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_page_object(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Page object not found")
    return result


@router.put("/page-objects/{id}", response_model=PageObjectResponse)
def update_page_object(
    id: str, body: PageObjectUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_page_object(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Page object not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/page-objects/{id}", status_code=204)
def delete_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_page_object(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Page object not found")
    return None


# Locator Endpoints
@router.get("/locators", response_model=LocatorListResponse)
def list_locators(
    search: Optional[str] = Query(default=None),
    page_object_id: Optional[str] = Query(default=None),
    locator_type: Optional[str] = Query(default=None),
    stability_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_locators(
        store,
        search=search,
        page_object_id=page_object_id,
        locator_type=locator_type,
        stability_status=stability_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/locators", response_model=LocatorResponse, status_code=201)
def create_locator(body: LocatorCreate, store: dict[str, Any] = Depends(get_store)):
    page_object = core.get_page_object(store, body.page_object_id)
    if not page_object:
        raise HTTPException(status_code=404, detail="Page object not found")
    return core.create_locator(store, body)


@router.get("/locators/{id}", response_model=LocatorResponse)
def get_locator(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_locator(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Locator not found")
    return result


@router.put("/locators/{id}", response_model=LocatorResponse)
def update_locator(
    id: str, body: LocatorUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_locator(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Locator not found")
    return result


@router.delete("/locators/{id}", status_code=204)
def delete_locator(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_locator(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Locator not found")
    return None


# TestExecution Endpoints
@router.get("/test-executions", response_model=TestExecutionListResponse)
def list_test_executions(
    test_case_id: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    browser: Optional[str] = Query(default=None),
    execution_mode: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_executions(
        store,
        test_case_id=test_case_id,
        framework=framework,
        status=status,
        browser=browser,
        execution_mode=execution_mode,
        from_date=from_date,
        to_date=to_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(
    body: TestExecutionCreate, store: dict[str, Any] = Depends(get_store)
):
    test_case = core.get_test_case(store, body.test_case_id)
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    return core.create_test_execution(store, body)


@router.get("/test-executions/{id}", response_model=TestExecutionResponse)
def get_test_execution(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_execution(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.delete("/test-executions/{id}", status_code=204)
def delete_test_execution(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_test_execution(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return None


# ParityValidation Endpoints
@router.get("/parity-validations", response_model=ParityValidationListResponse)
def list_parity_validations(
    test_case_id: Optional[str] = Query(default=None),
    parity_status: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="validated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_parity_validations(
        store,
        test_case_id=test_case_id,
        parity_status=parity_status,
        from_date=from_date,
        to_date=to_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/parity-validations", response_model=ParityValidationResponse, status_code=201
)
def create_parity_validation(
    body: ParityValidationCreate, store: dict[str, Any] = Depends(get_store)
):
    test_case = core.get_test_case(store, body.test_case_id)
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")

    playwright_exec = core.get_test_execution(store, body.playwright_execution_id)
    if not playwright_exec:
        raise HTTPException(status_code=404, detail="Playwright execution not found")

    selenium_exec = core.get_test_execution(store, body.selenium_execution_id)
    if not selenium_exec:
        raise HTTPException(status_code=404, detail="Selenium execution not found")

    if playwright_exec.get("framework") != "playwright":
        raise HTTPException(
            status_code=422,
            detail="Playwright execution must have framework=playwright",
        )

    if selenium_exec.get("framework") != "selenium":
        raise HTTPException(
            status_code=422,
            detail="Selenium execution must have framework=selenium",
        )

    return core.create_parity_validation(store, body, playwright_exec, selenium_exec)


@router.get("/parity-validations/{id}", response_model=ParityValidationResponse)
def get_parity_validation(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_parity_validation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Parity validation not found")
    return result


@router.delete("/parity-validations/{id}", status_code=204)
def delete_parity_validation(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_parity_validation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Parity validation not found")
    return None


# Defect Endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    test_case_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    defect_type: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store,
        search=search,
        test_case_id=test_case_id,
        severity=severity,
        status=status,
        defect_type=defect_type,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreate, store: dict[str, Any] = Depends(get_store)):
    if body.test_case_id:
        test_case = core.get_test_case(store, body.test_case_id)
        if not test_case:
            raise HTTPException(status_code=404, detail="Test case not found")
    return core.create_defect(store, body)


@router.get("/defects/{id}", response_model=DefectResponse)
def get_defect(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_defect(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{id}", response_model=DefectResponse)
def update_defect(
    id: str, body: DefectUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_defect(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{id}", status_code=204)
def delete_defect(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_defect(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Milestone Endpoints
@router.get("/milestones", response_model=MilestoneListResponse)
def list_milestones(
    week_number: Optional[int] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="week_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_milestones(
        store,
        week_number=week_number,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/milestones", response_model=MilestoneResponse, status_code=201)
def create_milestone(body: MilestoneCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_milestone(store, body)


@router.get("/milestones/{id}", response_model=MilestoneResponse)
def get_milestone(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_milestone(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return result


@router.put("/milestones/{id}", response_model=MilestoneResponse)
def update_milestone(
    id: str, body: MilestoneUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_milestone(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return result


@router.delete("/milestones/{id}", status_code=204)
def delete_milestone(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_milestone(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return None


# TeamMember Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    competency_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        competency_level=competency_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_member(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str, body: TeamMemberUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_team_member(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team_member(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/migration-stats", response_model=MigrationStats)
def get_migration_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_migration_stats(store)


@router.get("/dashboard/parity-summary", response_model=ParitySummary)
def get_parity_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_parity_summary(store)


@router.get("/dashboard/defect-summary", response_model=DefectSummary)
def get_defect_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_defect_summary(store)


# Report Endpoints
@router.get("/reports/parity", response_model=ParityReport)
def get_parity_report(
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    category: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_parity_report(
        store, from_date=from_date, to_date=to_date, category=category
    )


@router.get("/reports/execution-performance", response_model=ExecutionPerformanceReport)
def get_execution_performance_report(
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_execution_performance_report(
        store, from_date=from_date, to_date=to_date
    )


@router.post("/reports/export", response_model=ReportExportResponse)
def export_report(body: ReportExportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.export_report(store, body)