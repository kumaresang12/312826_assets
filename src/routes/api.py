from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PlaywrightTestCreate, PlaywrightTestUpdate, PlaywrightTestResponse,
    PageObjectCreate, PageObjectUpdate, PageObjectResponse,
    SeleniumTestCreate, SeleniumTestUpdate, SeleniumTestResponse,
    TestExecutionCreate, TestExecutionResponse,
    DefectCreate, DefectUpdate, DefectResponse,
    ParityValidationCreate, ParityValidationResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse,
    DocumentationCreate, DocumentationUpdate, DocumentationResponse,
    DashboardStatsResponse, QualityMetricsResponse,
    PaginatedPlaywrightTests, PaginatedPageObjects, PaginatedSeleniumTests,
    PaginatedTestExecutions, PaginatedDefects, PaginatedParityValidations,
    PaginatedTeamMembers, PaginatedDocumentation,
    BatchImportRequest, BatchImportResponse, MigrationProgressResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# PlaywrightTest Endpoints
@router.get("/playwright-tests", response_model=PaginatedPlaywrightTests)
def list_playwright_tests(
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    migration_status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_playwright_tests(
        store, category=category, priority=priority, migration_status=migration_status,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/playwright-tests", response_model=PlaywrightTestResponse, status_code=201)
def create_playwright_test(body: PlaywrightTestCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_playwright_test(store, body)


@router.post("/playwright-tests/import-batch", response_model=BatchImportResponse, status_code=201)
def import_playwright_tests_batch(body: BatchImportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.import_playwright_tests_batch(store, body.tests)


@router.get("/playwright-tests/{id}", response_model=PlaywrightTestResponse)
def get_playwright_test(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_playwright_test(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Playwright test not found")
    return result


@router.put("/playwright-tests/{id}", response_model=PlaywrightTestResponse)
def update_playwright_test(id: str, body: PlaywrightTestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_playwright_test(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Playwright test not found")
    return result


@router.delete("/playwright-tests/{id}", status_code=204)
def delete_playwright_test(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_playwright_test(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Playwright test not found")
        elif error == "has_references":
            raise HTTPException(status_code=409, detail="Cannot delete: Playwright test has linked Selenium tests")
    return None


# PageObject Endpoints
@router.get("/page-objects", response_model=PaginatedPageObjects)
def list_page_objects(
    component_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_page_objects(
        store, component_type=component_type, status=status, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/page-objects", response_model=PageObjectResponse, status_code=201)
def create_page_object(body: PageObjectCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_page_object(store, body)
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


@router.get("/page-objects/{id}", response_model=PageObjectResponse)
def get_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_page_object(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Page object not found")
    return result


@router.put("/page-objects/{id}", response_model=PageObjectResponse)
def update_page_object(id: str, body: PageObjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_page_object(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Page object not found")
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


@router.delete("/page-objects/{id}", status_code=204)
def delete_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_page_object(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Page object not found")
        elif error == "in_use":
            raise HTTPException(status_code=409, detail="Cannot delete: Page object is in use by Selenium tests")
    return None


# SeleniumTest Endpoints
@router.get("/selenium-tests", response_model=PaginatedSeleniumTests)
def list_selenium_tests(
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    playwright_test_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_selenium_tests(
        store, category=category, status=status, playwright_test_id=playwright_test_id,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/selenium-tests", response_model=SeleniumTestResponse, status_code=201)
def create_selenium_test(body: SeleniumTestCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_selenium_test(store, body)
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


@router.get("/selenium-tests/{id}", response_model=SeleniumTestResponse)
def get_selenium_test(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_selenium_test(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Selenium test not found")
    return result


@router.put("/selenium-tests/{id}", response_model=SeleniumTestResponse)
def update_selenium_test(id: str, body: SeleniumTestUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_selenium_test(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Selenium test not found")
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


@router.delete("/selenium-tests/{id}", status_code=204)
def delete_selenium_test(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_selenium_test(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Selenium test not found")
    return None


# TestExecution Endpoints
@router.get("/test-executions", response_model=PaginatedTestExecutions)
def list_test_executions(
    selenium_test_id: Optional[str] = Query(None),
    browser: Optional[str] = Query(None),
    execution_mode: Optional[str] = Query(None),
    result: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: Optional[str] = Query(None),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_executions(
        store, selenium_test_id=selenium_test_id, browser=browser, execution_mode=execution_mode,
        result=result, date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(body: TestExecutionCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_test_execution(store, body)
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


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


# Defect Endpoints
@router.get("/defects", response_model=PaginatedDefects)
def list_defects(
    priority: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    defect_type: Optional[str] = Query(None),
    selenium_test_id: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None, max_length=100),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_defects(
        store, priority=priority, status=status, defect_type=defect_type,
        selenium_test_id=selenium_test_id, assigned_to=assigned_to, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_defect(store, body)
    if error:
        raise HTTPException(status_code=404, detail=error)
    return result


@router.get("/defects/{id}", response_model=DefectResponse)
def get_defect(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_defect(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{id}", response_model=DefectResponse)
def update_defect(id: str, body: DefectUpdate, store: dict[str, Any] = Depends(get_store)):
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


# ParityValidation Endpoints
@router.get("/parity-validations", response_model=PaginatedParityValidations)
def list_parity_validations(
    validation_result: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    sort_by: Optional[str] = Query(None),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_parity_validations(
        store, validation_result=validation_result, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/parity-validations", response_model=ParityValidationResponse, status_code=201)
def create_parity_validation(body: ParityValidationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_parity_validation(store, body)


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


# TeamMember Endpoints
@router.get("/team-members", response_model=PaginatedTeamMembers)
def list_team_members(
    role: Optional[str] = Query(None),
    proficiency_level: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(
        store, role=role, proficiency_level=proficiency_level, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.create_team_member(store, body)
    if error:
        raise HTTPException(status_code=400, detail=error)
    return result


@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_member(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(id: str, body: TeamMemberUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_team_member(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Team member not found")
    if error:
        raise HTTPException(status_code=400, detail=error)
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_team_member(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
        elif error == "has_assignments":
            raise HTTPException(status_code=409, detail="Cannot delete: Team member has assigned defects")
    return None


# Documentation Endpoints
@router.get("/documentation", response_model=PaginatedDocumentation)
def list_documentation(
    doc_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=200),
    sort_by: Optional[str] = Query(None),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documentation_list(
        store, doc_type=doc_type, search=search, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/documentation", response_model=DocumentationResponse, status_code=201)
def create_documentation(body: DocumentationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_documentation(store, body)


@router.get("/documentation/{id}", response_model=DocumentationResponse)
def get_documentation(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_documentation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Documentation not found")
    return result


@router.put("/documentation/{id}", response_model=DocumentationResponse)
def update_documentation(id: str, body: DocumentationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_documentation(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Documentation not found")
    return result


@router.delete("/documentation/{id}", status_code=204)
def delete_documentation(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_documentation(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Documentation not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/migration-progress", response_model=MigrationProgressResponse)
def get_migration_progress(store: dict[str, Any] = Depends(get_store)):
    return core.get_migration_progress(store)


@router.get("/dashboard/quality-metrics", response_model=QualityMetricsResponse)
def get_quality_metrics(
    days: int = Query(30, ge=7, le=90),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_metrics(store, days)