export type UserRole = "Employee" | "Agent" | "Admin";
export type RequestStatus = "Open" | "In Progress" | "Waiting" | "Resolved" | "Closed";
export type Priority = "Low" | "Medium" | "High" | "Critical";
export type CommentVisibility = "Public" | "Internal";
export type SLAStatus = "On Track" | "At Risk" | "Breached";
export type BulkAction = "ChangeStatus" | "Assign";

export interface ErrorDetail { code: string; message: string; details?: Record<string, string> | null; }
export interface ErrorResponse { error: ErrorDetail; }
export interface SuccessResponse { success: boolean; }
export interface NotificationPreferences { requestCreated: boolean; requestAssigned: boolean; statusChanged: boolean; commentAdded: boolean; slaWarning: boolean; }
export interface LoginRequest { email: string; password: string; role: UserRole; }
export interface UserResponse { id: string; name: string; email: string; role: UserRole; active: boolean; }
export interface LoginResponse { token: string; user: UserResponse; }
export interface UserCreateRequest { name: string; email: string; role: UserRole; }
export interface UserUpdateRequest { name?: string; role?: UserRole; active?: boolean; }
export interface UserUpdateResponse { success: boolean; user: UserResponse; }
export interface AttachmentInput { fileName: string; fileType: string; fileSize: number; }
export interface AttachmentResponse extends AttachmentInput { id: string; uploadedBy: string; uploadedAt: string; }
export interface CommentCreateRequest { body: string; visibility: CommentVisibility; }
export interface CommentResponse { id: string; requestId: string; authorId: string; body: string; visibility: CommentVisibility; createdAt: string; }
export interface ActivityLogEntryResponse { id: string; requestId: string; actorId: string; action: string; previousValue: string | null; newValue: string | null; createdAt: string; }
export interface ServiceRequestCreateRequest { title: string; categoryId: string; subCategoryId: string; priority: Priority; description: string; dueDate?: string | null; assigneeId?: string | null; attachments: AttachmentInput[]; }
export interface ServiceRequestCreateResponse { id: string; ticketId: string; status: RequestStatus; }
export interface ServiceRequestSummaryResponse { id: string; ticketId: string; title: string; status: RequestStatus; priority: Priority; categoryId: string; requesterId: string; assigneeId: string | null; createdAt: string; dueDate: string | null; updatedAt: string; slaStatus: SLAStatus; }
export interface PaginatedRequestsResponse { items: ServiceRequestSummaryResponse[]; page: number; pageSize: number; totalItems: number; totalPages: number; }
export interface ServiceRequestDetailResponse extends ServiceRequestSummaryResponse { description: string; subCategoryId: string; resolvedAt: string | null; attachments: AttachmentResponse[]; comments: CommentResponse[]; activityLog: ActivityLogEntryResponse[]; }
export interface ServiceRequestUpdateRequest { status?: RequestStatus | null; assigneeId?: string | null; priority?: Priority | null; dueDate?: string | null; }
export interface ServiceRequestUpdateResponse { success: boolean; request: ServiceRequestDetailResponse; }
export interface BulkRequestRequest { requestIds: string[]; action: BulkAction; status?: RequestStatus | null; assigneeId?: string | null; }
export interface BulkFailure { requestId: string; reason: string; }
export interface BulkRequestResponse { success: boolean; updatedCount: number; failed: BulkFailure[]; }
export interface DashboardKpis { total: number; open: number; resolved: number; avgResolutionHours: number | null; }
export interface StatusBreakdownItem { status: RequestStatus; count: number; }
export interface RequestTrendItem { date: string; count: number; }
export interface DashboardResponse { kpis: DashboardKpis; statusBreakdown: StatusBreakdownItem[]; requestTrend: RequestTrendItem[]; recentRequests: ServiceRequestSummaryResponse[]; }
export interface ReportKpis { total: number; open: number; resolved: number; slaBreaches: number; avgResolutionHours: number | null; }
export interface VolumeByWeekItem { week: string; count: number; }
export interface RequestsByCategoryItem { category: string; count: number; }
export interface ResolutionTimeTrendItem { date: string; avgHours: number | null; }
export interface AgentPerformanceItem { agentId: string; agentName: string; assignedCount: number; resolvedCount: number; avgResolutionHours: number | null; slaBreachCount: number; }
export interface ReportsResponse { kpis: ReportKpis; volumeByWeek: VolumeByWeekItem[]; requestsByCategory: RequestsByCategoryItem[]; resolutionTimeTrend: ResolutionTimeTrendItem[]; agentPerformance: AgentPerformanceItem[]; }
export interface ReportExportResponse { fileName: string; contentType: string; content: string; }
export interface GeneralSettings { serviceDeskName: string; supportEmail: string; businessHoursStart: string; businessHoursEnd: string; timezone: string; }
export interface SubCategoryResponse { id: string; name: string; }
export interface SubCategoryInput { id?: string | null; name: string; }
export interface CategoryResponse { id: string; name: string; subCategories: SubCategoryResponse[]; }
export interface CategoryCreateRequest { name: string; subCategories: SubCategoryInput[]; }
export interface CategoryUpdateRequest extends CategoryCreateRequest {}
export interface SLARuleResponse { priority: Priority; hours: number; }
export interface SLARulesUpdateRequest { rules: SLARuleResponse[]; }
export interface SettingsResponse { general: GeneralSettings | null; categories: CategoryResponse[]; slaRules: SLARuleResponse[]; notificationPreferences: NotificationPreferences; }
