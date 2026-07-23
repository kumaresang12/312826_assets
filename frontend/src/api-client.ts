import type {
  Activity,
  AgentPerformance,
  Attachment,
  BulkActionRequest,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Comment,
  CommentCreate,
  DashboardCharts,
  DashboardKPIs,
  GeneralSettings,
  LoginRequest,
  LoginResponse,
  NotificationPreferences,
  ReportSummary,
  Request,
  RequestCreate,
  RequestFilters,
  RequestListResponse,
  RequestUpdate,
  RequestWithDetails,
  SLARule,
  SLARuleCreate,
  SLARuleUpdate,
  SubCategory,
  User,
  UserCreate,
  UserRole,
  UserUpdate,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
}

// Health check
export async function healthCheck(): Promise<{ status: string; service: string }> {
  return fetchJSON('/api/health');
}

// Auth
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJSON('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await fetchJSON('/api/auth/logout', { method: 'POST' });
}

export async function getCurrentUser(): Promise<User> {
  return fetchJSON('/api/auth/me');
}

// Dashboard
export async function getDashboardKPIs(): Promise<DashboardKPIs> {
  return fetchJSON('/api/dashboard/kpis');
}

export async function getDashboardCharts(days: number = 7): Promise<DashboardCharts> {
  return fetchJSON(`/api/dashboard/charts?days=${days}`);
}

export async function getRecentRequests(limit: number = 10): Promise<Request[]> {
  return fetchJSON(`/api/dashboard/recent?limit=${limit}`);
}

// Requests
export async function listRequests(
  filters: RequestFilters = {},
  page: number = 1,
  pageSize: number = 25,
  sortBy: string = 'created_at',
  sortOrder: string = 'desc'
): Promise<RequestListResponse> {
  const params = new URLSearchParams();
  params.set('page', page.toString());
  params.set('page_size', pageSize.toString());
  params.set('sort_by', sortBy);
  params.set('sort_order', sortOrder);

  if (filters.status?.length) params.set('status', filters.status.join(','));
  if (filters.priority?.length) params.set('priority', filters.priority.join(','));
  if (filters.category_id?.length) params.set('category_id', filters.category_id.join(','));
  if (filters.assigned_to_id?.length) params.set('assigned_to_id', filters.assigned_to_id.join(','));
  if (filters.sla_status) params.set('sla_status', filters.sla_status);
  if (filters.search) params.set('search', filters.search);
  if (filters.start_date) params.set('start_date', filters.start_date);
  if (filters.end_date) params.set('end_date', filters.end_date);

  return fetchJSON(`/api/requests?${params.toString()}`);
}

export async function listMyRequests(
  filters: RequestFilters = {},
  page: number = 1,
  pageSize: number = 25
): Promise<RequestListResponse> {
  const params = new URLSearchParams();
  params.set('page', page.toString());
  params.set('page_size', pageSize.toString());

  if (filters.status?.length) params.set('status', filters.status.join(','));
  if (filters.priority?.length) params.set('priority', filters.priority.join(','));
  if (filters.search) params.set('search', filters.search);

  return fetchJSON(`/api/requests/my?${params.toString()}`);
}

export async function createRequest(data: RequestCreate): Promise<Request> {
  return fetchJSON('/api/requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getRequest(id: string): Promise<RequestWithDetails> {
  return fetchJSON(`/api/requests/${id}`);
}

export async function updateRequest(id: string, data: RequestUpdate): Promise<Request> {
  return fetchJSON(`/api/requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(id: string, reason?: string): Promise<void> {
  const params = reason ? `?reason=${encodeURIComponent(reason)}` : '';
  await fetchJSON(`/api/requests/${id}${params}`, { method: 'DELETE' });
}

export async function bulkAction(data: BulkActionRequest): Promise<{ message: string; count: number }> {
  return fetchJSON('/api/requests/bulk', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Comments
export async function listComments(requestId: string): Promise<Comment[]> {
  return fetchJSON(`/api/requests/${requestId}/comments`);
}

export async function createComment(requestId: string, data: CommentCreate): Promise<Comment> {
  return fetchJSON(`/api/requests/${requestId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateComment(commentId: string, content: string): Promise<Comment> {
  return fetchJSON(`/api/comments/${commentId}`, {
    method: 'PUT',
    body: JSON.stringify({ content }),
  });
}

export async function deleteComment(commentId: string): Promise<void> {
  await fetchJSON(`/api/comments/${commentId}`, { method: 'DELETE' });
}

// Attachments
export async function listAttachments(requestId: string): Promise<Attachment[]> {
  return fetchJSON(`/api/requests/${requestId}/attachments`);
}

export async function deleteAttachment(attachmentId: string): Promise<void> {
  await fetchJSON(`/api/attachments/${attachmentId}`, { method: 'DELETE' });
}

// Activity
export async function listActivities(requestId: string): Promise<Activity[]> {
  return fetchJSON(`/api/requests/${requestId}/activity`);
}

// Categories
export async function listCategories(isActive?: boolean): Promise<Category[]> {
  const params = isActive !== undefined ? `?is_active=${isActive}` : '';
  return fetchJSON(`/api/categories${params}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchJSON('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCategory(id: string): Promise<Category> {
  return fetchJSON(`/api/categories/${id}`);
}

export async function updateCategory(id: string, data: CategoryUpdate): Promise<Category> {
  return fetchJSON(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await fetchJSON(`/api/categories/${id}`, { method: 'DELETE' });
}

// Subcategories
export async function listSubcategories(categoryId?: string): Promise<SubCategory[]> {
  const params = categoryId ? `?category_id=${categoryId}` : '';
  return fetchJSON(`/api/subcategories${params}`);
}

// SLA Rules
export async function listSLARules(isActive?: boolean): Promise<SLARule[]> {
  const params = isActive !== undefined ? `?is_active=${isActive}` : '';
  return fetchJSON(`/api/sla-rules${params}`);
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return fetchJSON('/api/sla-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getSLARule(id: string): Promise<SLARule> {
  return fetchJSON(`/api/sla-rules/${id}`);
}

export async function updateSLARule(id: string, data: SLARuleUpdate): Promise<SLARule> {
  return fetchJSON(`/api/sla-rules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSLARule(id: string): Promise<void> {
  await fetchJSON(`/api/sla-rules/${id}`, { method: 'DELETE' });
}

// Users
export async function listUsers(
  role?: UserRole,
  isActive?: boolean,
  search?: string
): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (isActive !== undefined) params.set('is_active', isActive.toString());
  if (search) params.set('search', search);
  const query = params.toString();
  return fetchJSON(`/api/users${query ? `?${query}` : ''}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJSON('/api/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUser(id: string): Promise<User> {
  return fetchJSON(`/api/users/${id}`);
}

export async function updateUser(id: string, data: UserUpdate): Promise<User> {
  return fetchJSON(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await fetchJSON(`/api/users/${id}`, { method: 'DELETE' });
}

// Reports
export async function getReportSummary(startDate: string, endDate: string): Promise<ReportSummary> {
  return fetchJSON(`/api/reports/summary?start_date=${startDate}&end_date=${endDate}`);
}

export async function getAgentPerformance(startDate: string, endDate: string): Promise<AgentPerformance[]> {
  return fetchJSON(`/api/reports/agents?start_date=${startDate}&end_date=${endDate}`);
}

export async function getVolumeReport(days: number = 30): Promise<DashboardCharts> {
  return fetchJSON(`/api/reports/volume?days=${days}`);
}

export async function getCategoryReport(): Promise<{ category: Category; count: number }[]> {
  return fetchJSON('/api/reports/categories');
}

// Settings
export async function getGeneralSettings(): Promise<GeneralSettings> {
  return fetchJSON('/api/settings/general');
}

export async function updateGeneralSettings(data: GeneralSettings): Promise<GeneralSettings> {
  return fetchJSON('/api/settings/general', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getNotificationPreferences(): Promise<NotificationPreferences> {
  return fetchJSON('/api/notifications/preferences');
}

export async function updateNotificationPreferences(data: NotificationPreferences): Promise<NotificationPreferences> {
  return fetchJSON('/api/notifications/preferences', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}
