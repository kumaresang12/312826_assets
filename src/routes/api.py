from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from src.database import get_store
from src.services import core
from src.schemas import (
    UserRegistrationRequest,
    UserResponse,
    UserListResponse,
    UserUpdateRequest,
    LoginRequest,
    RefreshTokenRequest,
    AuthTokenResponse,
    CourseCreateRequest,
    CourseUpdateRequest,
    CourseResponse,
    CourseListResponse,
    DocumentUploadRequest,
    DocumentUploadResponse,
    DocumentResponse,
    DocumentListResponse,
    ApplicationCreateRequest,
    ApplicationUpdateRequest,
    ApplicationReviewRequest,
    ApplicationResponse,
    ApplicationDetailResponse,
    ApplicationListResponse,
    AuditLogListResponse,
    DashboardStatsResponse,
)

router = APIRouter()


def get_current_user_id(authorization: Optional[str] = Header(default=None)) -> Optional[str]:
    """Extract user_id from Authorization header (simplified token handling)."""
    if not authorization:
        return None
    if authorization.startswith("Bearer "):
        token = authorization[7:]
        # In real implementation, decode JWT. For demo, token format: "user_<user_id>"
        if token.startswith("user_"):
            return token[5:]
    return None


def require_auth(authorization: Optional[str] = Header(default=None)) -> str:
    """Require authentication and return user_id."""
    user_id = get_current_user_id(authorization)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user_id


# Auth Endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(
    body: UserRegistrationRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.register_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/login", response_model=AuthTokenResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_user(store, body.email, body.password)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/refresh", response_model=AuthTokenResponse)
def refresh_token(
    body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.refresh_access_token(store, body.refresh_token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# User Endpoints
@router.get("/users/me", response_model=UserResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


@router.put("/users/me", response_model=UserResponse)
def update_current_user(
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Course Endpoints
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(store, search=search, status=status, page=page, page_size=page_size)


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreateRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    # Check if user is admin
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return core.create_course(store, body, user_id)


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    body: CourseUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.update_course(store, course_id, body, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.delete_course(store, course_id, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete course with enrollments")
    return None


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_user_documents(
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    return core.list_user_documents(store, user_id)


@router.post("/documents", response_model=DocumentUploadResponse, status_code=201)
def upload_document(
    body: DocumentUploadRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.upload_document(store, user_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    is_admin = user and user.get("role") == "ADMIN"
    result = core.get_document(store, document_id, user_id, is_admin)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.delete_document(store, document_id, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete document after application submission")
    return None


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    is_admin = user and user.get("role") == "ADMIN"
    return core.get_applications(
        store, user_id=user_id, is_admin=is_admin, status=status, search=search, page=page, page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.create_application(store, user_id, body.course_id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/applications/{application_id}", response_model=ApplicationDetailResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    is_admin = user and user.get("role") == "ADMIN"
    result = core.get_application_detail(store, application_id, user_id, is_admin)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.update_application(store, application_id, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/applications/{application_id}/submit", response_model=ApplicationResponse)
def submit_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    result = core.submit_application(store, application_id, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/applications/{application_id}/review", response_model=ApplicationResponse)
def review_application(
    application_id: str,
    body: ApplicationReviewRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.review_application(store, application_id, user_id, body.decision, body.review_comments)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Admin Endpoints
@router.get("/admin/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return core.list_users(store, role=role, search=search, page=page, page_size=page_size)


@router.get("/admin/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
    current_user_id: str = Depends(require_auth),
):
    user = core.get_user(store, current_user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    target_user = core.get_user(store, user_id)
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    return target_user


@router.get("/admin/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    action: Optional[str] = Query(default=None),
    admin_id: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return core.list_audit_logs(
        store, action=action, admin_id=admin_id, start_date=start_date, end_date=end_date, page=page, page_size=page_size
    )


@router.get("/admin/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(require_auth),
):
    user = core.get_user(store, user_id)
    if not user or user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return core.get_dashboard_stats(store)