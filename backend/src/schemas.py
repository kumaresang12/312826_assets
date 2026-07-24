from datetime import date, datetime
from enum import StrEnum

from pydantic import BaseModel, EmailStr, Field


class UserRole(StrEnum):
    EMPLOYEE = "Employee"
    AGENT = "Agent"
    ADMIN = "Admin"


class RequestStatus(StrEnum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    WAITING = "Waiting"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Priority(StrEnum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class CommentVisibility(StrEnum):
    PUBLIC = "Public"
    INTERNAL = "Internal"


class SLAStatus(StrEnum):
    ON_TRACK = "On Track"
    AT_RISK = "At Risk"
    BREACHED = "Breached"


class BulkAction(StrEnum):
    CHANGE_STATUS = "ChangeStatus"
    ASSIGN = "Assign"


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict[str, str] | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail


class SuccessResponse(BaseModel):
    success: bool = True


class NotificationPreferences(BaseModel):
    requestCreated: bool = True
    requestAssigned: bool = True
    statusChanged: bool = True
    commentAdded: bool = True
    slaWarning: bool = True


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)
    role: UserRole


class UserResponse(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: UserRole
    active: bool


class LoginResponse(BaseModel):
    token: str
    user: UserResponse


class UserCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    role: UserRole


class UserUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    role: UserRole | None = None
    active: bool | None = None


class UserUpdateResponse(BaseModel):
    success: bool
    user: UserResponse


class AttachmentInput(BaseModel):
    fileName: str
    fileType: str
    fileSize: int = Field(gt=0, le=5_000_000)


class AttachmentResponse(AttachmentInput):
    id: str
    uploadedBy: str
    uploadedAt: datetime


class CommentCreateRequest(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    visibility: CommentVisibility = CommentVisibility.PUBLIC


class CommentResponse(BaseModel):
    id: str
    requestId: str
    authorId: str
    body: str
    visibility: CommentVisibility
    createdAt: datetime


class ActivityLogEntryResponse(BaseModel):
    id: str
    requestId: str
    actorId: str
    action: str
    previousValue: str | None = None
    newValue: str | None = None
    createdAt: datetime


class ServiceRequestCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    categoryId: str
    subCategoryId: str
    priority: Priority
    description: str = Field(min_length=10, max_length=2000)
    dueDate: date | None = None
    assigneeId: str | None = None
    attachments: list[AttachmentInput] = []


class ServiceRequestCreateResponse(BaseModel):
    id: str
    ticketId: str
    status: RequestStatus


class ServiceRequestSummaryResponse(BaseModel):
    id: str
    ticketId: str
    title: str
    status: RequestStatus
    priority: Priority
    categoryId: str
    requesterId: str
    assigneeId: str | None = None
    createdAt: datetime
    dueDate: date | None = None
    updatedAt: datetime
    slaStatus: SLAStatus


class PaginatedRequestsResponse(BaseModel):
    items: list[ServiceRequestSummaryResponse]
    page: int
    pageSize: int
    totalItems: int
    totalPages: int


class ServiceRequestDetailResponse(ServiceRequestSummaryResponse):
    description: str
    subCategoryId: str
    resolvedAt: datetime | None = None
    attachments: list[AttachmentResponse]
    comments: list[CommentResponse]
    activityLog: list[ActivityLogEntryResponse]


class ServiceRequestUpdateRequest(BaseModel):
    status: RequestStatus | None = None
    assigneeId: str | None = None
    priority: Priority | None = None
    dueDate: date | None = None


class ServiceRequestUpdateResponse(BaseModel):
    success: bool
    request: ServiceRequestDetailResponse


class BulkRequestRequest(BaseModel):
    requestIds: list[str] = Field(min_length=1)
    action: BulkAction
    status: RequestStatus | None = None
    assigneeId: str | None = None


class BulkFailure(BaseModel):
    requestId: str
    reason: str


class BulkRequestResponse(BaseModel):
    success: bool
    updatedCount: int
    failed: list[BulkFailure]


class DashboardKpis(BaseModel):
    total: int
    open: int
    resolved: int
    avgResolutionHours: float | None


class StatusBreakdownItem(BaseModel):
    status: RequestStatus
    count: int


class RequestTrendItem(BaseModel):
    date: date
    count: int


class DashboardResponse(BaseModel):
    kpis: DashboardKpis
    statusBreakdown: list[StatusBreakdownItem]
    requestTrend: list[RequestTrendItem]
    recentRequests: list[ServiceRequestSummaryResponse]


class ReportKpis(BaseModel):
    total: int
    open: int
    resolved: int
    slaBreaches: int
    avgResolutionHours: float | None


class VolumeByWeekItem(BaseModel):
    week: str
    count: int


class RequestsByCategoryItem(BaseModel):
    category: str
    count: int


class ResolutionTimeTrendItem(BaseModel):
    date: date
    avgHours: float | None


class AgentPerformanceItem(BaseModel):
    agentId: str
    agentName: str
    assignedCount: int
    resolvedCount: int
    avgResolutionHours: float | None
    slaBreachCount: int


class ReportsResponse(BaseModel):
    kpis: ReportKpis
    volumeByWeek: list[VolumeByWeekItem]
    requestsByCategory: list[RequestsByCategoryItem]
    resolutionTimeTrend: list[ResolutionTimeTrendItem]
    agentPerformance: list[AgentPerformanceItem]


class ReportExportResponse(BaseModel):
    fileName: str
    contentType: str = "text/csv"
    content: str


class GeneralSettings(BaseModel):
    serviceDeskName: str = Field(min_length=1)
    supportEmail: EmailStr
    businessHoursStart: str
    businessHoursEnd: str
    timezone: str


class SubCategoryResponse(BaseModel):
    id: str
    name: str


class SubCategoryInput(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1, max_length=80)


class CategoryResponse(BaseModel):
    id: str
    name: str
    subCategories: list[SubCategoryResponse]


class CategoryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    subCategories: list[SubCategoryInput] = []


class CategoryUpdateRequest(CategoryCreateRequest):
    pass


class SLARuleResponse(BaseModel):
    priority: Priority
    hours: int = Field(gt=0)


class SLARulesUpdateRequest(BaseModel):
    rules: list[SLARuleResponse]


class SettingsResponse(BaseModel):
    general: GeneralSettings | None = None
    categories: list[CategoryResponse]
    slaRules: list[SLARuleResponse]
    notificationPreferences: NotificationPreferences
