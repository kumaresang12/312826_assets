/**
 * API client for Service Request Tracker
 */

import type {
  AgentPerformance,
  BulkUpdateRequest,
  Category,
  CategoryCreate,
  CategoryDistribution,
  CategoryUpdate,
  Comment,
  CommentCreate,
  GeneralSettings,
  KPIMetrics,
  LoginResponse,
  NotificationPreferences,
  Request,
  RequestCreate,
  RequestDetail,
  RequestFilters,
  RequestListItem,
  RequestPriority,
  RequestUpdate,
  ReportSummary,
  SLARule,
  SLARuleUpdate,
  StatusDistribution,
  SubCategory,
  SubCategoryCreate,
  TrendDataPoint,
  User,
  UserCreate,
  UserLogin,
  UserRole,
  UserUpdate,
  WeeklyVolume,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}/api${endpoint}`;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }

  return response.json();
}

// ==================== Auth ====================

export async function login(data: UserLogin): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCurrentUser(userId: string): Promise<User> {
  return request<User>(`/auth/me?user_id=${encodeURIComponent(userId)}`);
}

// ==================== Users ====================

export async function getUsers(): Promise<User[]> {
  return request<User[]>('/users');
}

export async function getAgents(): Promise<User[]> {
  return request<User[]>('/users/agents');
}

export async function createUser(data: UserCreate): Promise<User> {
  return request<User>('/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<User> {
  return request<User>(`/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return request<User>(`/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// ==================== Categories ====================

export async function getCategories(): Promise<Category[]> {
  return request<Category[]>('/categories');
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return request<Category>('/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCategory(categoryId: string): Promise<Category> {
  return request<Category>(`/categories/${categoryId}`);
}

export async function updateCategory(
  categoryId: string,
  data: CategoryUpdate
): Promise<Category> {
  return request<Category>(`/categories/${categoryId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await request<{ message: string }>(`/categories/${categoryId}`, {
    method: 'DELETE',
  });
}

export async function addSubCategory(
  categoryId: string,
  data: SubCategoryCreate
): Promise<SubCategory> {
  return request<SubCategory>(`/categories/${categoryId}/subcategories`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== Requests ====================

export async function getRequests(filters?: RequestFilters): Promise<RequestListItem[]> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    if (filters.category_id) params.set('category_id', filters.category_id);
    if (filters.assignee_id) params.set('assignee_id', filters.assignee_id);
    if (filters.requester_id) params.set('requester_id', filters.requester_id);
    if (filters.search) params.set('search', filters.search);
    if (filters.start_date) params.set('start_date', filters.start_date);
    if (filters.end_date) params.set('end_date', filters.end_date);
  }
  const query = params.toString();
  return request<RequestListItem[]>(`/requests${query ? `?${query}` : ''}`);
}

export async function createRequest(
  data: RequestCreate,
  requesterId: string
): Promise<Request> {
  return request<Request>(`/requests?requester_id=${encodeURIComponent(requesterId)}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getRequestDetail(
  requestId: string,
  userRole?: UserRole
): Promise<RequestDetail> {
  const params = userRole ? `?user_role=${userRole}` : '';
  return request<RequestDetail>(`/requests/${requestId}${params}`);
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate,
  userId: string
): Promise<Request> {
  return request<Request>(
    `/requests/${requestId}?user_id=${encodeURIComponent(userId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    }
  );
}

export async function bulkUpdateRequests(
  data: BulkUpdateRequest,
  userId: string
): Promise<Request[]> {
  return request<Request[]>(
    `/requests/bulk-update?user_id=${encodeURIComponent(userId)}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

// ==================== Comments ====================

export async function addComment(
  requestId: string,
  data: CommentCreate,
  authorId: string
): Promise<Comment> {
  return request<Comment>(
    `/requests/${requestId}/comments?author_id=${encodeURIComponent(authorId)}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

export async function getComments(
  requestId: string,
  includeInternal: boolean = true
): Promise<Comment[]> {
  return request<Comment[]>(
    `/requests/${requestId}/comments?include_internal=${includeInternal}`
  );
}

// ==================== SLA Rules ====================

export async function getSLARules(): Promise<SLARule[]> {
  return request<SLARule[]>('/sla-rules');
}

export async function getSLARule(priority: RequestPriority): Promise<SLARule> {
  return request<SLARule>(`/sla-rules/${priority}`);
}

export async function updateSLARule(
  priority: RequestPriority,
  data: SLARuleUpdate
): Promise<SLARule> {
  return request<SLARule>(`/sla-rules/${priority}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// ==================== Reports ====================

export async function getKPIMetrics(): Promise<KPIMetrics> {
  return request<KPIMetrics>('/reports/kpi');
}

export async function getStatusDistribution(): Promise<StatusDistribution[]> {
  return request<StatusDistribution[]>('/reports/status-distribution');
}

export async function getTrends(days: number = 30): Promise<TrendDataPoint[]> {
  return request<TrendDataPoint[]>(`/reports/trends?days=${days}`);
}

export async function getCategoryDistribution(): Promise<CategoryDistribution[]> {
  return request<CategoryDistribution[]>('/reports/category-distribution');
}

export async function getAgentPerformance(
  startDate?: string,
  endDate?: string
): Promise<AgentPerformance[]> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const query = params.toString();
  return request<AgentPerformance[]>(
    `/reports/agent-performance${query ? `?${query}` : ''}`
  );
}

export async function getReportSummary(
  startDate?: string,
  endDate?: string
): Promise<ReportSummary> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const query = params.toString();
  return request<ReportSummary>(`/reports/summary${query ? `?${query}` : ''}`);
}

export async function getWeeklyVolume(
  startDate?: string,
  endDate?: string
): Promise<WeeklyVolume[]> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const query = params.toString();
  return request<WeeklyVolume[]>(
    `/reports/weekly-volume${query ? `?${query}` : ''}`
  );
}

// ==================== Settings ====================

export async function getGeneralSettings(): Promise<GeneralSettings> {
  return request<GeneralSettings>('/settings/general');
}

export async function updateGeneralSettings(
  data: Partial<GeneralSettings>
): Promise<GeneralSettings> {
  return request<GeneralSettings>('/settings/general', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences> {
  return request<NotificationPreferences>(`/settings/notifications/${userId}`);
}

export async function updateNotificationPreferences(
  userId: string,
  data: NotificationPreferences
): Promise<NotificationPreferences> {
  return request<NotificationPreferences>(`/settings/notifications/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}
