from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    MilestoneCreate, MilestoneUpdate, MilestoneResponse, MilestoneListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    TestResultCreate, TestResultUpdate, TestResultResponse, TestResultListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_application(store, body)


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Milestone Endpoints
@router.get("/applications/{application_id}/milestones", response_model=MilestoneListResponse)
def list_application_milestones(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    app = core.get_application(store, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.list_application_milestones(store, application_id)


@router.post("/applications/{application_id}/milestones", response_model=MilestoneResponse, status_code=201)
def create_milestone(
    application_id: str,
    body: MilestoneCreate,
    store: dict[str, Any] = Depends(get_store),
):
    app = core.get_application(store, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_milestone(store, application_id, body)


@router.put("/milestones/{milestone_id}", response_model=MilestoneResponse)
def update_milestone(
    milestone_id: str,
    body: MilestoneUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_milestone(store, milestone_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return result


@router.delete("/milestones/{milestone_id}", status_code=204)
def delete_milestone(
    milestone_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_milestone(store, milestone_id)
    if not success:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return None


# Team Member Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    training_status: Optional[str] = Query(default=None),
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
        training_status=training_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store),
):
    existing = core.find_team_member_by_email(store, body.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    return core.create_team_member(store, body)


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
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.email:
        existing = core.find_team_member_by_email(store, body.email)
        if existing and existing["id"] != team_member_id:
            raise HTTPException(status_code=400, detail="Email already exists")
    result = core.update_team_member(store, team_member_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.delete("/team-members/{team_member_id}", status_code=204)
def delete_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_team_member(store, team_member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Test Result Endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    application_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_results(
        store,
        application_id=application_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    app = core.get_application(store, body.application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if body.passed_tests + body.failed_tests + body.blocked_tests > body.total_tests:
        raise HTTPException(status_code=400, detail="Test counts exceed total tests")
    return core.create_test_result(store, body)


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.put("/test-results/{test_result_id}", response_model=TestResultResponse)
def update_test_result(
    test_result_id: str,
    body: TestResultUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_result(store, test_result_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_result(store, test_result_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)