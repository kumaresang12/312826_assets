from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Response, status

from src.schemas import (
    BulkRequestRequest,
    BulkRequestResponse,
    CategoryCreateRequest,
    CategoryResponse,
    CategoryUpdateRequest,
    CommentCreateRequest,
    CommentResponse,
    DashboardResponse,
    GeneralSettings,
    LoginRequest,
    LoginResponse,
    NotificationPreferences,
    PaginatedRequestsResponse,
    Priority,
    ReportExportResponse,
    ReportsResponse,
    RequestStatus,
    ServiceRequestCreateRequest,
    ServiceRequestCreateResponse,
    ServiceRequestDetailResponse,
    ServiceRequestUpdateRequest,
    ServiceRequestUpdateResponse,
    SettingsResponse,
    SLARuleResponse,
    SLARulesUpdateRequest,
    SuccessResponse,
    UserCreateRequest,
    UserResponse,
    UserUpdateRequest,
    UserUpdateResponse,
)
from src.schemas import UserRole
from src.services import core

router = APIRouter(prefix="/api")


def _token(authorization: Annotated[str | None, Header()] = None) -> str | None:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1]
    return None


def current_user(token: Annotated[str | None, Depends(_token)]) -> dict:
    return core.authenticate(token)


@router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "Service Desk"}


@router.post("/auth/login", response_model=LoginResponse)
async def login(payload: LoginRequest) -> LoginResponse:
    return core.login(payload)


@router.post("/auth/logout", response_model=SuccessResponse)
async def logout(token: Annotated[str | None, Depends(_token)]) -> SuccessResponse:
    core.logout(token)
    return SuccessResponse(success=True)


@router.get("/auth/me", response_model=UserResponse)
async def me(user: Annotated[dict, Depends(current_user)]) -> UserResponse:
    return core._user_response(user)


@router.get("/dashboard", response_model=DashboardResponse)
async def dashboard(user: Annotated[dict, Depends(current_user)]) -> DashboardResponse:
    return core.dashboard(user)


@router.get("/requests", response_model=PaginatedRequestsResponse)
async def list_requests(
    user: Annotated[dict, Depends(current_user)],
    mine: bool = False,
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    status: RequestStatus | None = None,
    priority: Priority | None = None,
    categoryId: str | None = None,
    sort: str = "updatedAt",
    direction: str = "desc",
) -> PaginatedRequestsResponse:
    return core.list_requests(user, mine, page, pageSize, search, status, priority, categoryId, sort, direction)


@router.post("/requests", response_model=ServiceRequestCreateResponse, status_code=status.HTTP_201_CREATED)
async def create_request(payload: ServiceRequestCreateRequest, user: Annotated[dict, Depends(current_user)]) -> ServiceRequestCreateResponse:
    return core.create_request(payload, user)


@router.post("/requests/bulk", response_model=BulkRequestResponse)
async def bulk_requests(payload: BulkRequestRequest, user: Annotated[dict, Depends(current_user)]) -> BulkRequestResponse:
    return core.bulk_update(payload, user)


@router.get("/requests/{requestId}", response_model=ServiceRequestDetailResponse)
async def get_request(requestId: str, user: Annotated[dict, Depends(current_user)]) -> ServiceRequestDetailResponse:
    return core.get_request(requestId, user)


@router.patch("/requests/{requestId}", response_model=ServiceRequestUpdateResponse)
async def update_request(requestId: str, payload: ServiceRequestUpdateRequest, user: Annotated[dict, Depends(current_user)]) -> ServiceRequestUpdateResponse:
    return core.update_request(requestId, payload, user)


@router.post("/requests/{requestId}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def add_comment(requestId: str, payload: CommentCreateRequest, user: Annotated[dict, Depends(current_user)]) -> CommentResponse:
    return core.add_comment(requestId, payload, user)


@router.get("/reports", response_model=ReportsResponse)
async def reports(user: Annotated[dict, Depends(current_user)]) -> ReportsResponse:
    return core.reports(user)


@router.get("/reports/export", response_model=ReportExportResponse)
async def export_report(user: Annotated[dict, Depends(current_user)]) -> ReportExportResponse:
    return core.export_report(user)


@router.get("/settings", response_model=SettingsResponse)
async def settings(user: Annotated[dict, Depends(current_user)]) -> SettingsResponse:
    return core.get_settings(user)


@router.patch("/settings/general", response_model=GeneralSettings)
async def update_general(payload: GeneralSettings, user: Annotated[dict, Depends(current_user)]) -> GeneralSettings:
    return core.update_general(payload, user)


@router.get("/settings/categories", response_model=list[CategoryResponse])
async def categories(user: Annotated[dict, Depends(current_user)]) -> list[CategoryResponse]:
    return core.list_categories()


@router.post("/settings/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
async def create_category(payload: CategoryCreateRequest, user: Annotated[dict, Depends(current_user)]) -> CategoryResponse:
    return core.create_category(payload, user)


@router.patch("/settings/categories/{categoryId}", response_model=CategoryResponse)
async def update_category(categoryId: str, payload: CategoryUpdateRequest, user: Annotated[dict, Depends(current_user)]) -> CategoryResponse:
    return core.update_category(categoryId, payload, user)


@router.delete("/settings/categories/{categoryId}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(categoryId: str, user: Annotated[dict, Depends(current_user)]) -> Response:
    core.delete_category(categoryId, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/settings/sla-rules", response_model=list[SLARuleResponse])
async def sla_rules(user: Annotated[dict, Depends(current_user)]) -> list[SLARuleResponse]:
    return core.get_settings(user).slaRules


@router.patch("/settings/sla-rules", response_model=list[SLARuleResponse])
async def update_sla_rules(payload: SLARulesUpdateRequest, user: Annotated[dict, Depends(current_user)]) -> list[SLARuleResponse]:
    return core.update_sla_rules(payload, user)


@router.patch("/settings/notifications", response_model=NotificationPreferences)
async def update_notifications(payload: NotificationPreferences, user: Annotated[dict, Depends(current_user)]) -> NotificationPreferences:
    return core.update_notifications(payload, user)


@router.get("/users", response_model=list[UserResponse])
async def users(user: Annotated[dict, Depends(current_user)]) -> list[UserResponse]:
    return core.list_users(user)


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(payload: UserCreateRequest, user: Annotated[dict, Depends(current_user)]) -> UserResponse:
    return core.create_user(payload, user)


@router.patch("/users/{userId}", response_model=UserUpdateResponse)
async def update_user(userId: str, payload: UserUpdateRequest, user: Annotated[dict, Depends(current_user)]) -> UserUpdateResponse:
    return core.update_user(userId, payload, user)
