from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    StudentRegistrationRequest, StudentResponse, StudentUpdateRequest,
    LoginRequest, RefreshTokenRequest, AuthResponse,
    CourseCreateRequest, CourseUpdateRequest, CourseResponse,
    EnrollmentResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/students/register", response_model=StudentResponse, status_code=201)
def register_student(body: StudentRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_student(store, body)

@router.get("/students/verify-email")
def verify_email(token: str, store: dict[str, Any] = Depends(get_store)):
    core.verify_student_email(store, token)
    return {"message": "Email verified successfully"}

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("/auth/login", response_model=AuthResponse)
def login_student(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_student(store, body.email, body.password)

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    return core.refresh_auth_token(store, body.refresh_token)

@router.get("/courses", response_model=List[CourseResponse])
def get_courses(
    category: List[str] = Query(default=[]),
    level: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(
        store,
        category=category or None,
        level=level or None,
        status=status or None
    )

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(id: str, body: CourseUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{id}", status_code=204)
def delete_course(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_course(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return Response(status_code=204)

@router.get("/enrollments", response_model=List[EnrollmentResponse])
def get_enrollments(
    student_id: str = Query(default=None),
    course_id: str = Query(default=None),
    status: List[str] = Query(default=[]),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(
        store,
        student_id=student_id,
        course_id=course_id,
        status=status or None
    )