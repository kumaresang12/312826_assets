from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, UserCreate, UserResponse, UserListResponse,
    CohortCreate, CohortUpdate, CohortResponse, CohortListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    CartResponse, CartItemCreate, CartItemResponse,
    EnrollmentResponse, EnrollmentListResponse, EnrollmentReview,
    FacultyDashboardResponse
)
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse, status_code=200)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body.email, body.password)

# Student endpoints
@router.get("/students/me/cohort", response_model=CohortResponse, status_code=200)
def get_student_cohort(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_cohort(store, student["id"])

@router.get("/students/me/cart", response_model=CartResponse, status_code=200)
def get_student_cart(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_cart(store, student["id"])

@router.get("/students/me/enrollments", response_model=EnrollmentListResponse, status_code=200)
def get_student_enrollments(
    status: Optional[List[str]] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_enrollments(store, student["id"], status)

# Cohort endpoints
@router.get("/cohorts/{cohort_id}/courses", response_model=CourseListResponse, status_code=200)
def get_cohort_courses(
    cohort_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_cohort_courses(store, cohort_id, page, page_size)

# Cart endpoints
@router.post("/cart/items", response_model=CartItemResponse, status_code=201)
def add_cart_item(body: CartItemCreate, store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=422, detail="Student not found")
    return core.add_cart_item(store, student["id"], body.course_id)

@router.delete("/cart/items/{item_id}", status_code=204)
def remove_cart_item(item_id: str, store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    success = core.remove_cart_item(store, item_id, student["id"])
    if not success:
        raise HTTPException(status_code=404, detail="Cart item not found")

# Enrollment endpoints
@router.post("/enrollments/submit", response_model=EnrollmentResponse, status_code=201)
def submit_enrollment(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first student
    users = list(store["users"].values())
    student = next((u for u in users if u["role"] == "STUDENT"), None)
    if not student:
        raise HTTPException(status_code=422, detail="Student not found")
    return core.submit_enrollment(store, student["id"])

# Faculty endpoints
@router.get("/faculty/dashboard", response_model=FacultyDashboardResponse, status_code=200)
def get_faculty_dashboard(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first faculty member
    users = list(store["users"].values())
    faculty = next((u for u in users if u["role"] == "FACULTY"), None)
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
    return core.get_faculty_dashboard(store, faculty["id"])

@router.get("/faculty/enrollments", response_model=EnrollmentListResponse, status_code=200)
def get_faculty_enrollments(
    status: Optional[List[str]] = Query(default=None),
    cohort_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_faculty_enrollments(store, status, cohort_id, course_id, page, page_size)

@router.patch("/enrollments/{enrollment_id}/review", response_model=EnrollmentResponse, status_code=200)
def review_enrollment(
    enrollment_id: str,
    body: EnrollmentReview,
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, using first faculty member
    users = list(store["users"].values())
    faculty = next((u for u in users if u["role"] == "FACULTY"), None)
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found")
    return core.review_enrollment(store, enrollment_id, faculty["id"], body.status, body.feedback)

# Admin endpoints
@router.get("/admin/cohorts", response_model=CohortListResponse, status_code=200)
def get_cohorts(
    status: Optional[List[str]] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_cohorts(store, status)

@router.post("/admin/cohorts", response_model=CohortResponse, status_code=201)
def create_cohort(body: CohortCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_cohort(store, body)

@router.get("/admin/cohorts/{cohort_id}", response_model=CohortResponse, status_code=200)
def get_cohort(cohort_id: str, store: dict[str, Any] = Depends(get_store)):
    cohort = core.get_cohort(store, cohort_id)
    if not cohort:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return cohort

@router.put("/admin/cohorts/{cohort_id}", response_model=CohortResponse, status_code=200)
def update_cohort(cohort_id: str, body: CohortUpdate, store: dict[str, Any] = Depends(get_store)):
    cohort = core.update_cohort(store, cohort_id, body)
    if not cohort:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return cohort

@router.get("/admin/courses", response_model=CourseListResponse, status_code=200)
def get_admin_courses(
    search: Optional[str] = Query(default=None),
    instructor: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, search, instructor)

@router.post("/admin/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.put("/admin/courses/{course_id}", response_model=CourseResponse, status_code=200)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, course_id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.get("/admin/users", response_model=UserListResponse, status_code=200)
def get_users(
    role: Optional[List[str]] = Query(default=None),
    search: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role, search)

@router.post("/admin/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)