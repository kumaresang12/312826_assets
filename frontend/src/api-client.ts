/**
 * API client for HelpDesk Portal
 */

import type {
  ApiResponse,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Comment,
  CommentCreate,
  GeneralSettings,
  KPIMetrics,
  LoginRequest,
  LoginResponse,
  NotificationSettings,
  Priority,
  Request,
  RequestCreate,
  RequestEnriched,
  RequestStatus,
  RequestUpdate,
  RequestWithDetails,
  Settings,
  SLARule,
  SLARuleCreate,
  SLARuleUpdate,
  StatusBreakdown,
  Subcategory,
  SubcategoryCreate,
  TrendDataPoint,
  User,
  UserCreate,
  UserRole,
  UserStatus,
  UserUpdate,
  ReportSummary,
  CategoryBreakdown,
  AgentPerformance,
  WeeklyVolume,
} from "./types";

// Base URL from Vite's base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `API error: ${response.status}`);
  }

  return response.json();
}

// Auth API
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchApi<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<{ success: boolean; message: string }> {
  return fetchApi("/api/auth/logout", { method: "POST" });
}

// Users API
export async function getUsers(filters?: {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}): Promise<User[]> {
  const params = new URLSearchParams();
  if (filters?.role) params.append("role", filters.role);
  if (filters?.status) params.append("status", filters.status);
  if (filters?.search) params.append("search", filters.search);
  const query = params.toString();
  return fetchApi<User[]>(`/api/users${query ? `?${query}` : ""}`);
}

export async function getAgents(): Promise<User[]> {
  return fetchApi<User[]>("/api/users/agents");
}

export async function getUser(userId: string): Promise<User> {
  return fetchApi<User>(`/api/users/${userId}`);
}

export async function inviteUser(data: UserCreate): Promise<User> {
  return fetchApi<User>("/api/users/invite", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  userId: string,
  data: UserUpdate
): Promise<User> {
  return fetchApi<User>(`/api/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deactivateUser(
  userId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi(`/api/users/${userId}`, { method: "DELETE" });
}

// Categories API
export async function getCategories(activeOnly = false): Promise<Category[]> {
  const query = activeOnly ? "?active_only=true" : "";
  return fetchApi<Category[]>(`/api/categories${query}`);
}

export async function getCategory(categoryId: string): Promise<Category> {
  return fetchApi<Category>(`/api/categories/${categoryId}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchApi<Category>("/api/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCategory(
  categoryId: string,
  data: CategoryUpdate
): Promise<Category> {
  return fetchApi<Category>(`/api/categories/${categoryId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(
  categoryId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi(`/api/categories/${categoryId}`, { method: "DELETE" });
}

export async function getSubcategories(
  categoryId: string,
  activeOnly = false
): Promise<Subcategory[]> {
  const query = activeOnly ? "?active_only=true" : "";
  return fetchApi<Subcategory[]>(
    `/api/categories/${categoryId}/subcategories${query}`
  );
}

export async function createSubcategory(
  categoryId: string,
  data: SubcategoryCreate
): Promise<Subcategory> {
  return fetchApi<Subcategory>(`/api/categories/${categoryId}/subcategories`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Requests API
export interface RequestFilters {
  requester_id?: string;
  assignee_id?: string;
  status?: RequestStatus[];
  priority?: Priority[];
  category_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

export async function getRequests(
  filters?: RequestFilters
): Promise<ApiResponse<RequestEnriched[]>> {
  const params = new URLSearchParams();
  if (filters?.requester_id) params.append("requester_id", filters.requester_id);
  if (filters?.assignee_id !== undefined) params.append("assignee_id", filters.assignee_id);
  if (filters?.status?.length) params.append("status", filters.status.join(","));
  if (filters?.priority?.length) params.append("priority", filters.priority.join(","));
  if (filters?.category_id) params.append("category_id", filters.category_id);
  if (filters?.search) params.append("search", filters.search);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  if (filters?.page) params.append("page", String(filters.page));
  if (filters?.page_size) params.append("page_size", String(filters.page_size));
  if (filters?.sort_by) params.append("sort_by", filters.sort_by);
  if (filters?.sort_order) params.append("sort_order", filters.sort_order);
  const query = params.toString();
  return fetchApi<ApiResponse<RequestEnriched[]>>(
    `/api/requests${query ? `?${query}` : ""}`
  );
}

export async function getRequest(
  requestId: string
): Promise<RequestWithDetails> {
  return fetchApi<RequestWithDetails>(`/api/requests/${requestId}`);
}

export async function createRequest(
  data: RequestCreate,
  requesterId: string
): Promise<Request> {
  return fetchApi<Request>(`/api/requests?requester_id=${requesterId}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate,
  changedById: string
): Promise<Request> {
  return fetchApi<Request>(
    `/api/requests/${requestId}?changed_by_id=${changedById}`,
    {
      method: "PUT",
      body: JSON.stringify(data),
    }
  );
}

export async function updateRequestStatus(
  requestId: string,
  status: RequestStatus,
  changedById: string
): Promise<Request> {
  return fetchApi<Request>(
    `/api/requests/${requestId}/status?changed_by_id=${changedById}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export async function assignRequest(
  requestId: string,
  assigneeId: string | null,
  changedById: string
): Promise<Request> {
  return fetchApi<Request>(
    `/api/requests/${requestId}/assign?changed_by_id=${changedById}`,
    {
      method: "PATCH",
      body: JSON.stringify({ assignee_id: assigneeId }),
    }
  );
}

export async function deleteRequest(
  requestId: string,
  changedById: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi(`/api/requests/${requestId}?changed_by_id=${changedById}`, {
    method: "DELETE",
  });
}

export async function bulkUpdateStatus(
  requestIds: string[],
  status: RequestStatus,
  changedById: string
): Promise<{ success: boolean; updated_count: number }> {
  return fetchApi(
    `/api/requests/bulk-update?update_type=status&changed_by_id=${changedById}`,
    {
      method: "POST",
      body: JSON.stringify({ request_ids: requestIds, status }),
    }
  );
}

export async function bulkAssign(
  requestIds: string[],
  assigneeId: string | null,
  changedById: string
): Promise<{ success: boolean; updated_count: number }> {
  return fetchApi(
    `/api/requests/bulk-update?update_type=assign&changed_by_id=${changedById}`,
    {
      method: "POST",
      body: JSON.stringify({ request_ids: requestIds, assignee_id: assigneeId }),
    }
  );
}

export async function bulkUpdatePriority(
  requestIds: string[],
  priority: Priority,
  changedById: string
): Promise<{ success: boolean; updated_count: number }> {
  return fetchApi(
    `/api/requests/bulk-update?update_type=priority&changed_by_id=${changedById}`,
    {
      method: "POST",
      body: JSON.stringify({ request_ids: requestIds, priority }),
    }
  );
}

// Comments API
export async function getComments(
  requestId: string,
  includeInternal = true
): Promise<Comment[]> {
  const query = includeInternal ? "" : "?include_internal=false";
  return fetchApi<Comment[]>(`/api/requests/${requestId}/comments${query}`);
}

export async function createComment(
  requestId: string,
  data: CommentCreate,
  authorId: string
): Promise<Comment> {
  return fetchApi<Comment>(
    `/api/requests/${requestId}/comments?author_id=${authorId}`,
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function updateComment(
  commentId: string,
  content: string
): Promise<Comment> {
  return fetchApi<Comment>(`/api/comments/${commentId}`, {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
}

export async function deleteComment(
  commentId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi(`/api/comments/${commentId}`, { method: "DELETE" });
}

// Dashboard API
export async function getDashboardKPIs(
  userId?: string,
  role?: UserRole
): Promise<KPIMetrics> {
  const params = new URLSearchParams();
  if (userId) params.append("user_id", userId);
  if (role) params.append("role", role);
  const query = params.toString();
  return fetchApi<KPIMetrics>(`/api/dashboard/kpis${query ? `?${query}` : ""}`);
}

export async function getStatusChart(
  userId?: string,
  role?: UserRole
): Promise<StatusBreakdown[]> {
  const params = new URLSearchParams();
  if (userId) params.append("user_id", userId);
  if (role) params.append("role", role);
  const query = params.toString();
  return fetchApi<StatusBreakdown[]>(
    `/api/dashboard/status-chart${query ? `?${query}` : ""}`
  );
}

export async function getTrendData(
  days = 30,
  userId?: string,
  role?: UserRole
): Promise<TrendDataPoint[]> {
  const params = new URLSearchParams();
  params.append("days", String(days));
  if (userId) params.append("user_id", userId);
  if (role) params.append("role", role);
  return fetchApi<TrendDataPoint[]>(`/api/dashboard/trend?${params.toString()}`);
}

export async function getRecentRequests(
  limit = 10,
  userId?: string,
  role?: UserRole,
  assigneeId?: string
): Promise<RequestEnriched[]> {
  const params = new URLSearchParams();
  params.append("limit", String(limit));
  if (userId) params.append("user_id", userId);
  if (role) params.append("role", role);
  if (assigneeId) params.append("assignee_id", assigneeId);
  return fetchApi<RequestEnriched[]>(
    `/api/dashboard/recent?${params.toString()}`
  );
}

// Reports API
export async function getReportSummary(
  dateFrom?: string,
  dateTo?: string
): Promise<ReportSummary> {
  const params = new URLSearchParams();
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  const query = params.toString();
  return fetchApi<ReportSummary>(
    `/api/reports/summary${query ? `?${query}` : ""}`
  );
}

export async function getVolumeReport(
  dateFrom?: string,
  dateTo?: string
): Promise<WeeklyVolume[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  const query = params.toString();
  return fetchApi<WeeklyVolume[]>(
    `/api/reports/volume${query ? `?${query}` : ""}`
  );
}

export async function getCategoriesReport(
  dateFrom?: string,
  dateTo?: string
): Promise<CategoryBreakdown[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  const query = params.toString();
  return fetchApi<CategoryBreakdown[]>(
    `/api/reports/categories${query ? `?${query}` : ""}`
  );
}

export async function getResolutionTimeReport(
  dateFrom?: string,
  dateTo?: string
): Promise<Array<{ date: string; avg_hours: number }>> {
  const params = new URLSearchParams();
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  const query = params.toString();
  return fetchApi(`/api/reports/resolution-time${query ? `?${query}` : ""}`);
}

export async function getAgentPerformanceReport(
  dateFrom?: string,
  dateTo?: string
): Promise<AgentPerformance[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  const query = params.toString();
  return fetchApi<AgentPerformance[]>(
    `/api/reports/agent-performance${query ? `?${query}` : ""}`
  );
}

export async function exportReport(
  format: "csv" | "pdf" | "excel",
  dateFrom?: string,
  dateTo?: string
): Promise<{ success: boolean; message: string; download_url: string }> {
  const params = new URLSearchParams();
  params.append("format", format);
  if (dateFrom) params.append("date_from", dateFrom);
  if (dateTo) params.append("date_to", dateTo);
  return fetchApi(`/api/reports/export?${params.toString()}`);
}

// Settings API
export async function getSettings(): Promise<Settings> {
  return fetchApi<Settings>("/api/settings");
}

export async function updateGeneralSettings(
  data: GeneralSettings
): Promise<GeneralSettings> {
  return fetchApi<GeneralSettings>("/api/settings/general", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getSLARules(): Promise<SLARule[]> {
  return fetchApi<SLARule[]>("/api/settings/sla-rules");
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return fetchApi<SLARule>("/api/settings/sla-rules", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateSLARule(
  ruleId: string,
  data: SLARuleUpdate
): Promise<SLARule> {
  return fetchApi<SLARule>(`/api/settings/sla-rules/${ruleId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteSLARule(
  ruleId: string
): Promise<{ success: boolean; message: string }> {
  return fetchApi(`/api/settings/sla-rules/${ruleId}`, { method: "DELETE" });
}

export async function updateNotificationSettings(
  data: NotificationSettings
): Promise<NotificationSettings> {
  return fetchApi<NotificationSettings>("/api/settings/notifications", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}
