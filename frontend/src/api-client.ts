import {
  LoginRequest,
  LoginResponse,
  User,
  UserWithStats,
  UserCreate,
  UserUpdate,
  Category,
  CategoryWithChildren,
  CategoryCreate,
  CategoryUpdate,
  SLARule,
  SLARuleCreate,
  SLARuleUpdate,
  Request,
  RequestDetail,
  RequestCreate,
  RequestUpdate,
  RequestListParams,
  PaginatedResponse,
  BulkUpdateRequest,
  Comment,
  CommentCreate,
  ActivityLog,
  Notification,
  NotificationPreferences,
  GeneralSettings,
  DashboardKPIs,
  StatusDistribution,
  RequestTrend,
  CategoryBreakdown,
  AgentPerformance,
  UserRole,
  UserStatus,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Helper function for API calls
async function apiFetch<T>(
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
    const error = await response.json().catch(() => ({ detail: "An error occurred" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// Auth API
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await apiFetch("/api/v1/auth/logout", { method: "POST" });
}

export async function getCurrentUser(userId: string): Promise<User> {
  return apiFetch<User>(`/api/v1/auth/me?user_id=${userId}`);
}

// Users API
export async function getUsers(params?: {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}): Promise<User[]> {
  const searchParams = new URLSearchParams();
  if (params?.role) searchParams.set("role", params.role);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);
  const query = searchParams.toString();
  return apiFetch<User[]>(`/api/v1/users${query ? `?${query}` : ""}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return apiFetch<User>("/api/v1/users", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAgents(): Promise<User[]> {
  return apiFetch<User[]>("/api/v1/users/agents");
}

export async function getUser(userId: string): Promise<UserWithStats> {
  return apiFetch<UserWithStats>(`/api/v1/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return apiFetch<User>(`/api/v1/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  await apiFetch(`/api/v1/users/${userId}`, { method: "DELETE" });
}

export async function inviteUser(userId: string): Promise<void> {
  await apiFetch(`/api/v1/users/${userId}/invite`, { method: "POST" });
}

// Categories API
export async function getCategories(flat: boolean = false): Promise<CategoryWithChildren[]> {
  return apiFetch<CategoryWithChildren[]>(`/api/v1/categories?flat=${flat}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return apiFetch<Category>("/api/v1/categories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getCategory(categoryId: string): Promise<Category> {
  return apiFetch<Category>(`/api/v1/categories/${categoryId}`);
}

export async function updateCategory(categoryId: string, data: CategoryUpdate): Promise<Category> {
  return apiFetch<Category>(`/api/v1/categories/${categoryId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await apiFetch(`/api/v1/categories/${categoryId}`, { method: "DELETE" });
}

export async function getSubcategories(categoryId: string): Promise<Category[]> {
  return apiFetch<Category[]>(`/api/v1/categories/${categoryId}/subcategories`);
}

// SLA Rules API
export async function getSLARules(activeOnly: boolean = true): Promise<SLARule[]> {
  return apiFetch<SLARule[]>(`/api/v1/sla-rules?active_only=${activeOnly}`);
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return apiFetch<SLARule>("/api/v1/sla-rules", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getSLARule(ruleId: string): Promise<SLARule> {
  return apiFetch<SLARule>(`/api/v1/sla-rules/${ruleId}`);
}

export async function updateSLARule(ruleId: string, data: SLARuleUpdate): Promise<SLARule> {
  return apiFetch<SLARule>(`/api/v1/sla-rules/${ruleId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteSLARule(ruleId: string): Promise<void> {
  await apiFetch(`/api/v1/sla-rules/${ruleId}`, { method: "DELETE" });
}

// Requests API
export async function getRequests(
  params?: RequestListParams
): Promise<PaginatedResponse<Request>> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.priority) searchParams.set("priority", params.priority);
  if (params?.category_id) searchParams.set("category_id", params.category_id);
  if (params?.assignee_id) searchParams.set("assignee_id", params.assignee_id);
  if (params?.requester_id) searchParams.set("requester_id", params.requester_id);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());
  if (params?.sort_by) searchParams.set("sort_by", params.sort_by);
  if (params?.sort_order) searchParams.set("sort_order", params.sort_order);
  if (params?.user_id) searchParams.set("user_id", params.user_id);
  if (params?.user_role) searchParams.set("user_role", params.user_role);
  const query = searchParams.toString();
  return apiFetch<PaginatedResponse<Request>>(`/api/v1/requests${query ? `?${query}` : ""}`);
}

export async function createRequest(
  data: RequestCreate,
  requesterId: string
): Promise<Request> {
  return apiFetch<Request>(`/api/v1/requests?requester_id=${requesterId}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getRequest(requestId: string): Promise<RequestDetail> {
  return apiFetch<RequestDetail>(`/api/v1/requests/${requestId}`);
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate,
  userId: string
): Promise<Request> {
  return apiFetch<Request>(`/api/v1/requests/${requestId}?user_id=${userId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(requestId: string): Promise<void> {
  await apiFetch(`/api/v1/requests/${requestId}`, { method: "DELETE" });
}

export async function bulkUpdateRequests(
  data: BulkUpdateRequest,
  userId: string
): Promise<Request[]> {
  return apiFetch<Request[]>(`/api/v1/requests/bulk?user_id=${userId}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Comments API
export async function getRequestComments(
  requestId: string,
  includeInternal: boolean = false
): Promise<Comment[]> {
  return apiFetch<Comment[]>(
    `/api/v1/requests/${requestId}/comments?include_internal=${includeInternal}`
  );
}

export async function addComment(
  requestId: string,
  data: CommentCreate,
  authorId: string
): Promise<Comment> {
  return apiFetch<Comment>(
    `/api/v1/requests/${requestId}/comments?author_id=${authorId}`,
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

// Activity Log API
export async function getRequestActivity(requestId: string): Promise<ActivityLog[]> {
  return apiFetch<ActivityLog[]>(`/api/v1/requests/${requestId}/activity`);
}

// Notifications API
export async function getNotifications(
  userId: string,
  unreadOnly: boolean = false
): Promise<Notification[]> {
  return apiFetch<Notification[]>(
    `/api/v1/notifications?user_id=${userId}&unread_only=${unreadOnly}`
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await apiFetch(`/api/v1/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await apiFetch(`/api/v1/notifications/read-all?user_id=${userId}`, {
    method: "POST",
  });
}

// Settings API
export async function getGeneralSettings(): Promise<GeneralSettings> {
  return apiFetch<GeneralSettings>("/api/v1/settings/general");
}

export async function updateGeneralSettings(
  data: Partial<GeneralSettings>
): Promise<GeneralSettings> {
  return apiFetch<GeneralSettings>("/api/v1/settings/general", {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  return apiFetch<NotificationPreferences>(
    `/api/v1/settings/notifications?user_id=${userId}`
  );
}

export async function updateNotificationPreferences(
  userId: string,
  data: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  return apiFetch<NotificationPreferences>(
    `/api/v1/settings/notifications?user_id=${userId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
}

// Reports API
export async function getDashboardKPIs(
  userId?: string,
  userRole?: UserRole
): Promise<DashboardKPIs> {
  const searchParams = new URLSearchParams();
  if (userId) searchParams.set("user_id", userId);
  if (userRole) searchParams.set("user_role", userRole);
  const query = searchParams.toString();
  return apiFetch<DashboardKPIs>(
    `/api/v1/reports/dashboard${query ? `?${query}` : ""}`
  );
}

export async function getStatusDistribution(
  userId?: string,
  userRole?: UserRole
): Promise<StatusDistribution[]> {
  const searchParams = new URLSearchParams();
  if (userId) searchParams.set("user_id", userId);
  if (userRole) searchParams.set("user_role", userRole);
  const query = searchParams.toString();
  return apiFetch<StatusDistribution[]>(
    `/api/v1/reports/status-distribution${query ? `?${query}` : ""}`
  );
}

export async function getRequestTrend(days: number = 30): Promise<RequestTrend[]> {
  return apiFetch<RequestTrend[]>(`/api/v1/reports/request-trend?days=${days}`);
}

export async function getCategoryBreakdown(): Promise<CategoryBreakdown[]> {
  return apiFetch<CategoryBreakdown[]>("/api/v1/reports/category-breakdown");
}

export async function getAgentPerformance(): Promise<AgentPerformance[]> {
  return apiFetch<AgentPerformance[]>("/api/v1/reports/agent-performance");
}
