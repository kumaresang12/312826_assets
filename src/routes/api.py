from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ProfileUpdate, ProfileResponse,
    OnboardingStepCreate, OnboardingStepUpdate, OnboardingStepResponse, OnboardingStepListResponse,
    OnboardingProgressUpdate, OnboardingProgressResponse, OnboardingProgressListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    DashboardStats
)

router = APIRouter()


# Students
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    onboarding_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store, search=search, status=status, onboarding_status=onboarding_status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Student Profile
@router.get("/students/{student_id}/profile", response_model=ProfileResponse)
def get_student_profile(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student_profile(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}/profile", response_model=ProfileResponse)
def update_student_profile(student_id: str, body: ProfileUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student_profile(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


# Onboarding Steps
@router.get("/onboarding-steps", response_model=OnboardingStepListResponse)
def list_onboarding_steps(store: dict[str, Any] = Depends(get_store)):
    return core.get_onboarding_steps(store)


@router.post("/onboarding-steps", response_model=OnboardingStepResponse, status_code=201)
def create_onboarding_step(body: OnboardingStepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_onboarding_step(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Order index already exists")
    return result


@router.get("/onboarding-steps/{step_id}", response_model=OnboardingStepResponse)
def get_onboarding_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_onboarding_step(store, step_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Onboarding step not found")
    return result


@router.put("/onboarding-steps/{step_id}", response_model=OnboardingStepResponse)
def update_onboarding_step(step_id: str, body: OnboardingStepUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_onboarding_step(store, step_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Onboarding step not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Order index already exists")
    return result


@router.delete("/onboarding-steps/{step_id}", status_code=204)
def delete_onboarding_step(step_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_onboarding_step(store, step_id):
        raise HTTPException(status_code=404, detail="Onboarding step not found")
    return None


# Student Onboarding Progress
@router.get("/students/{student_id}/onboarding-progress", response_model=OnboardingProgressListResponse)
def get_student_onboarding_progress(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student_onboarding_progress(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}/onboarding-progress/{step_id}", response_model=OnboardingProgressResponse)
def update_student_onboarding_progress(
    student_id: str, step_id: str, body: OnboardingProgressUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student_onboarding_progress(store, student_id, step_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or step not found")
    return result


# Courses
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Course code already exists")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="End date must be after start date")
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if result == "has_enrollments":
        raise HTTPException(status_code=422, detail="Cannot delete course with active enrollments")
    return None


# Enrollments
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="enrolled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(
        store, student_id=student_id, course_id=course_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body)
    if result == "student_not_found":
        raise HTTPException(status_code=404, detail="Student not found")
    if result == "course_not_found":
        raise HTTPException(status_code=404, detail="Course not found")
    if result == "course_not_published":
        raise HTTPException(status_code=422, detail="Cannot enroll in non-published course")
    if result == "course_full":
        raise HTTPException(status_code=422, detail="Course is at capacity")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Student already enrolled in this course")
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_enrollment(store, enrollment_id):
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Documents
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    student_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store, student_id=student_id, document_type=document_type, verification_status=verification_status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(document_id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_document(store, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)