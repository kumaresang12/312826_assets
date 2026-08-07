from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.services import core
from src.schemas import (
    LearnerCreate,
    LearnerUpdate,
    LearnerResponse,
    LearnerListResponse,
    CourseCreate,
    CourseUpdate,
    CourseResponse,
    CourseListResponse,
    AssignmentCreate,
    AssignmentUpdate,
    AssignmentComplete,
    AssignmentResponse,
    AssignmentListResponse,
    ExemptionCreate,
    ExemptionUpdate,
    ExemptionResponse,
    ExemptionListResponse,
    NotificationCreate,
    NotificationResponse,
    NotificationListResponse,
    DashboardStats,
    PopulationType,
    LearnerStatusType,
    CourseCategoryType,
    AssignmentStatusType,
    ExemptionType,
    ExemptionStatusType,
    ChannelType,
    TemplateType,
    NotificationStatusType,
)

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Learner endpoints
@router.get("/learners", response_model=LearnerListResponse)
def list_learners(
    search: Optional[str] = Query(default=None),
    population: Optional[PopulationType] = Query(default=None),
    status: Optional[LearnerStatusType] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_learners(
        store,
        search=search,
        population=population,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/learners", response_model=LearnerResponse, status_code=201)
def create_learner(
    body: LearnerCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_learner(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/learners/{learner_id}", response_model=LearnerResponse)
def get_learner(
    learner_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_learner(store, learner_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Learner not found")
    return result


@router.put("/learners/{learner_id}", response_model=LearnerResponse)
def update_learner(
    learner_id: str,
    body: LearnerUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_learner(store, learner_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Learner not found")
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/learners/{learner_id}", status_code=204)
def delete_learner(
    learner_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_learner(store, learner_id)
    if not success:
        raise HTTPException(status_code=404, detail="Learner not found")
    return Response(status_code=204)


# Course endpoints
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    category: Optional[CourseCategoryType] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(
        store,
        search=search,
        category=category,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_course(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    body: CourseUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_course(store, course_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_course(store, course_id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return Response(status_code=204)


# Assignment endpoints
@router.get("/assignments", response_model=AssignmentListResponse)
def list_assignments(
    learner_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[AssignmentStatusType] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_assignments(
        store,
        learner_id=learner_id,
        course_id=course_id,
        status=status,
        is_overdue=is_overdue,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/assignments", response_model=AssignmentResponse, status_code=201)
def create_assignment(
    body: AssignmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_assignment(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/assignments/{assignment_id}", response_model=AssignmentResponse)
def get_assignment(
    assignment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_assignment(store, assignment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return result


@router.put("/assignments/{assignment_id}", response_model=AssignmentResponse)
def update_assignment(
    assignment_id: str,
    body: AssignmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_assignment(store, assignment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return result


@router.delete("/assignments/{assignment_id}", status_code=204)
def delete_assignment(
    assignment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_assignment(store, assignment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return Response(status_code=204)


@router.post(
    "/assignments/{assignment_id}/complete", response_model=AssignmentResponse
)
def complete_assignment(
    assignment_id: str,
    body: AssignmentComplete,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.complete_assignment(store, assignment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assignment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Exemption endpoints
@router.get("/exemptions", response_model=ExemptionListResponse)
def list_exemptions(
    learner_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    exemption_type: Optional[ExemptionType] = Query(default=None),
    status: Optional[ExemptionStatusType] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_exemptions(
        store,
        learner_id=learner_id,
        course_id=course_id,
        exemption_type=exemption_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/exemptions", response_model=ExemptionResponse, status_code=201)
def create_exemption(
    body: ExemptionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_exemption(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/exemptions/{exemption_id}", response_model=ExemptionResponse)
def get_exemption(
    exemption_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_exemption(store, exemption_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Exemption not found")
    return result


@router.put("/exemptions/{exemption_id}", response_model=ExemptionResponse)
def update_exemption(
    exemption_id: str,
    body: ExemptionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_exemption(store, exemption_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Exemption not found")
    return result


@router.delete("/exemptions/{exemption_id}", status_code=204)
def delete_exemption(
    exemption_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_exemption(store, exemption_id)
    if not success:
        raise HTTPException(status_code=404, detail="Exemption not found")
    return Response(status_code=204)


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    learner_id: Optional[str] = Query(default=None),
    assignment_id: Optional[str] = Query(default=None),
    channel: Optional[ChannelType] = Query(default=None),
    status: Optional[NotificationStatusType] = Query(default=None),
    template_type: Optional[TemplateType] = Query(default=None),
    sort_by: Optional[str] = Query(default=None),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        learner_id=learner_id,
        assignment_id=assignment_id,
        channel=channel,
        status=status,
        template_type=template_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_notification(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)