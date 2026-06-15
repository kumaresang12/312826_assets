from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    DashboardStatsResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    PageObjectCreate, PageObjectUpdate, PageObjectResponse, PageObjectListResponse,
    TestExecutionCreate, TestExecutionResponse, TestExecutionListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    ParityValidationCreate, ParityValidationResponse, ParityValidationListResponse, ParitySummaryResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    TrainingSessionCreate, TrainingSessionUpdate, TrainingSessionResponse, TrainingSessionListResponse,
    DocumentationCreate, DocumentationUpdate, DocumentationResponse, DocumentationListResponse,
    MeetingCreate, MeetingUpdate, MeetingResponse, MeetingListResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


# Test Cases
@router.get("/test-cases", response_model=TestCaseListResponse)
def get_test_cases(
    search: Optional[str] = Query(default=None, max_length=255),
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
        store, search=search, category=category, migration_status=migration_status,
        priority=priority, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(body: TestCaseCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_test_case(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/test-cases/{id}", response_model=TestCaseResponse)
def get_test_case(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_case(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{id}", response_model=TestCaseResponse)
def update_test_case(id: str, body: TestCaseUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_test_case(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test case not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/test-cases/{id}", status_code=204)
def delete_test_case(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_test_case(store, id):
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# Page Objects
@router.get("/page-objects", response_model=PageObjectListResponse)
def get_page_objects(
    search: Optional[str] = Query(default=None, max_length=255),
    component_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_page_objects(
        store, search=search, component_type=component_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/page-objects", response_model=PageObjectResponse, status_code=201)
def create_page_object(body: PageObjectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_page_object(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/page-objects/{id}", response_model=PageObjectResponse)
def get_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_page_object(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Page object not found")
    return result


@router.put("/page-objects/{id}", response_model=PageObjectResponse)
def update_page_object(id: str, body: PageObjectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_page_object(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Page object not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/page-objects/{id}", status_code=204)
def delete_page_object(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_page_object(store, id):
        raise HTTPException(status_code=404, detail="Page object not found")
    return None


# Test Executions
@router.get("/test-executions", response_model=TestExecutionListResponse)
def get_test_executions(
    test_case_id: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    browser: Optional[str] = Query(default=None),
    execution_mode: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_executions(
        store, test_case_id=test_case_id, framework=framework, result=result,
        browser=browser, execution_mode=execution_mode, date_from=date_from,
        date_to=date_to, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(body: TestExecutionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_test_execution(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/test-executions/{id}", response_model=TestExecutionResponse)
def get_test_execution(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_test_execution(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.delete("/test-executions/{id}", status_code=204)
def delete_test_execution(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_test_execution(store, id):
        raise HTTPException(status_code=404, detail="Test execution not found")
    return None


# Defects
@router.get("/defects", response_model=DefectListResponse)
def get_defects(
    search: Optional[str] = Query(default=None, max_length=255),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    defect_type: Optional[str] = Query(default=None),
    test_case_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store, search=search, severity=severity, status=status, defect_type=defect_type,
        test_case_id=test_case_id, assigned_to=assigned_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_defect(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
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
    if not core.delete_defect(store, id):
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Parity Validations
@router.get("/parity-validations", response_model=ParityValidationListResponse)
def get_parity_validations(
    test_case_id: Optional[str] = Query(default=None),
    validation_result: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="validated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_parity_validations(
        store, test_case_id=test_case_id, validation_result=validation_result,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/parity-validations", response_model=ParityValidationResponse, status_code=201)
def create_parity_validation(body: ParityValidationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_parity_validation(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/parity-validations/summary", response_model=ParitySummaryResponse)
def get_parity_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_parity_summary(store)


@router.get("/parity-validations/{id}", response_model=ParityValidationResponse)
def get_parity_validation(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_parity_validation(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Parity validation not found")
    return result


@router.delete("/parity-validations/{id}", status_code=204)
def delete_parity_validation(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_parity_validation(store, id):
        raise HTTPException(status_code=404, detail="Parity validation not found")
    return None


# Team Members
@router.get("/team-members", response_model=TeamMemberListResponse)
def get_team_members(
    search: Optional[str] = Query(default=None, max_length=255),
    role: Optional[str] = Query(default=None),
    proficiency_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store, search=search, role=role, proficiency_level=proficiency_level,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)):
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
def update_team_member(id: str, body: TeamMemberUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team_member(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_team_member(store, id):
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Training Sessions
@router.get("/training-sessions", response_model=TrainingSessionListResponse)
def get_training_sessions(
    search: Optional[str] = Query(default=None, max_length=255),
    session_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_training_sessions(
        store, search=search, session_type=session_type, status=status,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/training-sessions", response_model=TrainingSessionResponse, status_code=201)
def create_training_session(body: TrainingSessionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_training_session(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/training-sessions/{id}", response_model=TrainingSessionResponse)
def get_training_session(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_training_session(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Training session not found")
    return result


@router.put("/training-sessions/{id}", response_model=TrainingSessionResponse)
def update_training_session(id: str, body: TrainingSessionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_training_session(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Training session not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/training-sessions/{id}", status_code=204)
def delete_training_session(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_training_session(store, id):
        raise HTTPException(status_code=404, detail="Training session not found")
    return None


# Documentation
@router.get("/documentation", response_model=DocumentationListResponse)
def get_documentation(
    search: Optional[str] = Query(default=None, max_length=255),
    doc_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="updated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documentation_list(
        store, search=search, doc_type=doc_type, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/documentation", response_model=DocumentationResponse, status_code=201)
def create_documentation(body: DocumentationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_documentation(store, body)


@router.get("/documentation/{id}", response_model=DocumentationResponse)
def get_documentation_item(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_documentation_item(store, id)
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
    if not core.delete_documentation(store, id):
        raise HTTPException(status_code=404, detail="Documentation not found")
    return None


# Meetings
@router.get("/meetings", response_model=MeetingListResponse)
def get_meetings(
    search: Optional[str] = Query(default=None, max_length=255),
    meeting_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_meetings(
        store, search=search, meeting_type=meeting_type, status=status,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/meetings", response_model=MeetingResponse, status_code=201)
def create_meeting(body: MeetingCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_meeting(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/meetings/{id}", response_model=MeetingResponse)
def get_meeting(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_meeting(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return result


@router.put("/meetings/{id}", response_model=MeetingResponse)
def update_meeting(id: str, body: MeetingUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_meeting(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Meeting not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/meetings/{id}", status_code=204)
def delete_meeting(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_meeting(store, id):
        raise HTTPException(status_code=404, detail="Meeting not found")
    return None