from datetime import date
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    EmployeeRequest, EmployeeResponse, EmployeesResponse,
    CourseRequest, CourseResponse, CoursesResponse,
    EnrollmentRequest, EnrollmentUpdateRequest, EnrollmentResponse, EnrollmentsResponse,
    BatchEnrollmentRequest, BatchEnrollmentResponse,
    EscalationResponse, EscalationsResponse, EscalationUpdateRequest,
    DashboardMetrics
)
from src.services import core

router = APIRouter()

# Employee endpoints
@router.get("/employees", response_model=EmployeesResponse)
def get_employees(
    search: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    employment_status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, search, department, employment_status, page, page_size)

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_employee(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Employee not found")

# Course endpoints
@router.get("/courses", response_model=CoursesResponse)
def get_courses(
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, search, page, page_size)

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(
    id: str,
    body: CourseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

# Enrollment endpoints
@router.get("/enrollments", response_model=EnrollmentsResponse)
def get_enrollments(
    employee_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    completion_status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(store, employee_id, course_id, completion_status, page, page_size)

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: EnrollmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_enrollment(store, body)

@router.post("/enrollments/batch", response_model=BatchEnrollmentResponse, status_code=201)
def batch_enroll(
    body: BatchEnrollmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.batch_enroll(store, body.enrollments)

@router.get("/enrollments/{id}", response_model=EnrollmentResponse)
def get_enrollment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    enrollment = core.get_enrollment(store, id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.put("/enrollments/{id}", response_model=EnrollmentResponse)
def update_enrollment(
    id: str,
    body: EnrollmentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    enrollment = core.update_enrollment(store, id, body)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

# Dashboard endpoints
@router.get("/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics(
    department: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, department, course_id)

# Escalation endpoints
@router.get("/escalations", response_model=EscalationsResponse)
def get_escalations(
    escalation_level: Optional[int] = Query(None, ge=1, le=4),
    manager_email: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_escalations(store, escalation_level, manager_email, status, page, page_size)

@router.get("/escalations/{id}", response_model=EscalationResponse)
def get_escalation(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    escalation = core.get_escalation(store, id)
    if not escalation:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return escalation

@router.put("/escalations/{id}", response_model=EscalationResponse)
def update_escalation(
    id: str,
    body: EscalationUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    escalation = core.update_escalation(store, id, body)
    if not escalation:
        raise HTTPException(status_code=404, detail="Escalation not found")
    return escalation