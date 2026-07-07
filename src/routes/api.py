import csv
import io
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request
from fastapi.responses import Response

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, PaginatedUsers,
    ProfileCreateRequest, ProfileUpdateRequest, ProfileResponse, PaginatedProfiles,
    CourseCreateRequest, CourseUpdateRequest, CourseResponse, PaginatedCourses,
    EnrollmentRequestCreateRequest, EnrollmentRequestResponse, PaginatedEnrollmentRequests,
    EnrollmentRequestStatusUpdate, EnrollmentResponse, PaginatedEnrollments,
    AuditLogResponse, PaginatedAuditLogs, BulkCreateUsersResponse,
    LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse
)
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login_user(
    body: LoginRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    return core.login_user(store, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

@router.post("/auth/refresh", response_model=RefreshTokenResponse)
def refresh_token(
    body: RefreshTokenRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.refresh_token(store, body.refresh_token)

@router.post("/auth/logout", status_code=204)
def logout_user(store: dict[str, Any] = Depends(get_store)):
    return Response(status_code=204)

# User endpoints
@router.get("/users", response_model=PaginatedUsers)
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    sso_provider: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search, role, sso_provider, is_active, page, page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_user(store, id, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)

@router.post("/users/bulk", response_model=BulkCreateUsersResponse, status_code=201)
def bulk_create_users(
    csv_file: UploadFile = File(...),
    request: Request = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.bulk_create_users(store, csv_file, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

# Profile endpoints
@router.get("/profiles", response_model=PaginatedProfiles)
def get_profiles(
    search: Optional[str] = Query(None),
    program: Optional[str] = Query(None),
    year_level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_profiles(store, search, program, year_level, page, page_size)

@router.get("/profiles/{id}", response_model=ProfileResponse)
def get_profile(id: str, store: dict[str, Any] = Depends(get_store)):
    profile = core.get_profile(store, id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/profiles/{id}", response_model=ProfileResponse)
def update_profile(
    id: str,
    body: ProfileUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    profile = core.update_profile(store, id, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.get("/profiles/me", response_model=ProfileResponse)
def get_my_profile(store: dict[str, Any] = Depends(get_store)):
    # Mock current user ID for demo
    current_user_id = core._get_mock_current_user_id(store)
    profile = core.get_profile_by_user_id(store, current_user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("/profiles/me", response_model=ProfileResponse, status_code=201)
def create_my_profile(
    body: ProfileCreateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user ID for demo
    current_user_id = core._get_mock_current_user_id(store)
    return core.create_profile(store, current_user_id, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

@router.put("/profiles/me", response_model=ProfileResponse)
def update_my_profile(
    body: ProfileUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user ID for demo
    current_user_id = core._get_mock_current_user_id(store)
    profile = core.get_profile_by_user_id(store, current_user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    updated = core.update_profile(store, profile["id"], body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    return updated

# Course endpoints
@router.get("/courses", response_model=PaginatedCourses)
def get_courses(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    level: Optional[str] = Query(None),
    semester: Optional[str] = Query(None),
    is_active: Optional[bool] = Query(None),
    sort_by: str = Query("title"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, search, category, level, semester, is_active, sort_by, order, page, page_size)

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_course(store, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(
    id: str,
    body: CourseUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    course = core.update_course(store, id, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{id}", status_code=204)
def delete_course(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_course(store, id, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return Response(status_code=204)

# Enrollment request endpoints
@router.get("/enrollment-requests", response_model=PaginatedEnrollmentRequests)
def get_enrollment_requests(
    student_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    semester: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollment_requests(store, student_id, course_id, status, semester, sort_by, order, page, page_size)

@router.post("/enrollment-requests", response_model=EnrollmentRequestResponse, status_code=201)
def create_enrollment_request(
    body: EnrollmentRequestCreateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user ID for demo
    current_user_id = core._get_mock_current_user_id(store)
    return core.create_enrollment_request(store, current_user_id, body, str(request.client.host) if request.client else None, request.headers.get("user-agent"))

@router.get("/enrollment-requests/{id}", response_model=EnrollmentRequestResponse)
def get_enrollment_request(id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_enrollment_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Enrollment request not found")
    return request

@router.patch("/enrollment-requests/{id}", response_model=EnrollmentRequestResponse)
def update_enrollment_request_status(
    id: str,
    body: EnrollmentRequestStatusUpdate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current admin user ID for demo
    admin_id = core._get_mock_admin_user_id(store)
    updated = core.update_enrollment_request_status(
        store, id, body.status, body.admin_notes, admin_id,
        str(request.client.host) if request.client else None, request.headers.get("user-agent")
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Enrollment request not found")
    return updated

# Enrollment endpoints
@router.get("/enrollments", response_model=PaginatedEnrollments)
def get_enrollments(
    student_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    semester: Optional[str] = Query(None),
    sort_by: str = Query("enrollment_date"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(store, student_id, course_id, semester, sort_by, order, page, page_size)

@router.get("/enrollments/{id}", response_model=EnrollmentResponse)
def get_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.get_enrollment(store, id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    # Mock current user ID for demo
    current_user_id = core._get_mock_current_user_id(store)
    success = core.delete_enrollment(store, id, current_user_id, str(request.client.host) if request.client else None, request.headers.get("user-agent"))
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)

# Audit log endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogs)
def get_audit_logs(
    user_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    resource_type: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sort_by: str = Query("timestamp"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(store, user_id, action, resource_type, start_date, end_date, sort_by, order, page, page_size)