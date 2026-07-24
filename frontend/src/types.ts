/* Auth Types */
export type UserRole = "Employee" | "Agent" | "Admin";

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
  isActive: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginResponse {
  token: string;
  user: UserPublic;
}

/* User Types */
export interface UserInvite {
  name: string;
  email: string;
  role: UserRole;
}

export interface UserPatch {
  role?: UserRole;
  isActive?: boolean;
}

export interface UserInviteResponse {
  user: UserPublic;
  temporaryPassword: string;
}

/* Request Types */
export type RequestStatus = "Open" | "In Progress" | "Pending" | "Resolved" | "Closed";
export type Priority = "Low" | "Medium" | "High" | "Critical";
export type SLAStatus = "On Track" | "At Risk" | "Breached" | "Met" | "No SLA";

export interface AttachmentCreate {
  filename: string;
  contentType: string;
  sizeBytes: number;
  dataUrl: string;
}

export interface AttachmentOut {
  id: string;
  requestId: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  dataUrl: string;
  createdAt: string;
}

export interface RequestCreate {
  title: string;
  categoryId: string;
  subCategoryId: string;
  priority: Priority;
  description: string;
  dueDate?: string | null;
  assigneeId?: string | null;
  attachments?: AttachmentCreate[];
}

export interface RequestPatch {
  status?: RequestStatus;
  assigneeId?: string | null;
  priority?: Priority;
}

export interface RequestOut {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subCategoryId: string;
  subCategoryName: string;
  priority: Priority;
  status: RequestStatus;
  requesterId: string;
  requesterName: string;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  slaStatus: SLAStatus;
  slaBreachAt: string | null;
  commentCount: number;
  attachmentCount: number;
  attachments: AttachmentOut[];
}

export interface PaginatedRequests {
  items: RequestOut[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ActivityLogEntry {
  id: string;
  requestId: string;
  userId: string;
  userName: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  timestamp: string;
}

/* Comment Types */
export interface CommentCreate {
  body: string;
  isInternal?: boolean;
}

export interface CommentPatch {
  body: string;
}

export interface CommentOut {
  id: string;
  requestId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

/* Category Types */
export interface SubCategoryCreate {
  name: string;
}

export interface SubCategoryOut {
  id: string;
  categoryId: string;
  name: string;
  isDeleted: boolean;
  createdAt: string;
}

export interface CategoryCreate {
  name: string;
  description?: string | null;
}

export interface CategoryPatch {
  name?: string;
  description?: string | null;
}

export interface CategoryOut {
  id: string;
  name: string;
  description: string | null;
  isDeleted: boolean;
  createdAt: string;
  subCategories: SubCategoryOut[];
}

/* SLA Types */
export interface SLARuleCreate {
  categoryId: string;
  priority: Priority;
  responseTimeHours: number;
  resolutionTimeHours: number;
  escalationPolicy?: string | null;
}

export interface SLARulePatch {
  categoryId?: string;
  priority?: Priority;
  responseTimeHours?: number;
  resolutionTimeHours?: number;
  escalationPolicy?: string | null;
}

export interface SLARuleOut {
  id: string;
  categoryId: string;
  categoryName: string;
  priority: Priority;
  responseTimeHours: number;
  resolutionTimeHours: number;
  escalationPolicy: string | null;
  createdAt: string;
}

/* Report Types */
export interface ReportSummary {
  totalRequests: number;
  resolvedRequests: number;
  avgResolutionTimeHours: number | null;
  slaBreachRate: number;
  openRequests: number;
  pendingRequests: number;
}

export interface VolumeRow {
  week: string;
  count: number;
}

export interface CategoryVolumeRow {
  categoryId: string;
  categoryName: string;
  count: number;
}

export interface ResolutionTrendRow {
  week: string;
  avgResolutionTimeHours: number | null;
}

export interface AgentPerformanceRow {
  agentId: string;
  agentName: string;
  assignedTickets: number;
  resolvedTickets: number;
  avgResolutionTimeHours: number | null;
  slaBreachCount: number;
  satisfactionScore: number;
}

/* Settings Types */
export interface GeneralSettingsOut {
  organizationName: string;
  supportEmail: string;
  defaultPriority: string;
  defaultAssigneeId: string | null;
  timezone: string;
}

export interface GeneralSettingsPatch {
  organizationName?: string;
  supportEmail?: string;
  defaultPriority?: string;
  defaultAssigneeId?: string | null;
  timezone?: string;
}

export interface NotificationPrefsOut {
  newRequestCreated: boolean;
  statusChanged: boolean;
  commentAdded: boolean;
  slaBreached: boolean;
  assigned: boolean;
}

export interface NotificationPrefsPatch {
  newRequestCreated?: boolean;
  statusChanged?: boolean;
  commentAdded?: boolean;
  slaBreached?: boolean;
  assigned?: boolean;
}

/* Query Params */
export interface RequestQueryParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: string;
  priority?: string;
  categoryId?: string;
  search?: string;
  assigneeId?: string;
  myOnly?: boolean;
  startDate?: string;
  endDate?: string;
}
