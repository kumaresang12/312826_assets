import type {
  LoginRequest,
  LoginResponse,
  AuthStatus,
  User,
  UserCreate,
  UserUpdate,
  Category,
  CategoryCreate,
  CategoryUpdate,
  SLARule,
  SLARuleCreate,
  SLARuleUpdate,
  ServiceRequest,
  ServiceRequestCreate,
  ServiceRequestUpdate,
  PaginatedResponse,
  Comment,
  CommentCreate,
  CommentUpdate,
  ActivityLogEntry,
  Notification,
  NotificationConfiguration,
  DashboardStats,
  AgentStats,
  ReportData,
  BulkAssignRequest,
  BulkStatusChangeRequest,
  BulkPriorityChangeRequest,
  RequestFilters,
  Attachment,
  AttachmentCreate,
  UserRole,
  RequestStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// Auth
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await fetchJson('/api/auth/logout', { method: 'POST' });
}

export async function getAuthStatus(): Promise<AuthStatus> {
  return fetchJson('/api/auth/status');
}

export async function getCurrentUser(): Promise<User> {
  return fetchJson('/api/auth/me');
}

// Users
export async function getUsers(
  role?: UserRole,
  isActive?: boolean,
  search?: string
): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (isActive !== undefined) params.set('is_active', String(isActive));
  if (search) params.set('search', search);
  const query = params.toString();
  return fetchJson(`/api/users${query ? `?${query}` : ''}`);
}

export async function getUser(id: string): Promise<User> {
  return fetchJson(`/api/users/${id}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJson('/api/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(id: string, data: UserUpdate): Promise<User> {
  return fetchJson(`/api/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await fetchJson(`/api/users/${id}`, { method: 'DELETE' });
}

export async function updateMyProfile(data: UserUpdate): Promise<User> {
  return fetchJson('/api/users/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Categories
export async function getCategories(
  parentId?: string,
  isActive?: boolean
): Promise<Category[]> {
  const params = new URLSearchParams();
  if (parentId) params.set('parent_id', parentId);
  if (isActive !== undefined) params.set('is_active', String(isActive));
  const query = params.toString();
  return fetchJson(`/api/categories${query ? `?${query}` : ''}`);
}

export async function getCategory(id: string): Promise<Category> {
  return fetchJson(`/api/categories/${id}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchJson('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(id: string, data: CategoryUpdate): Promise<Category> {
  return fetchJson(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await fetchJson(`/api/categories/${id}`, { method: 'DELETE' });
}

export async function reorderCategories(order: { id: string; sort_order: number }[]): Promise<Category[]> {
  return fetchJson('/api/categories/reorder', {
    method: 'PUT',
    body: JSON.stringify(order),
  });
}

// SLA Rules
export async function getSLARules(isActive?: boolean): Promise<SLARule[]> {
  const params = new URLSearchParams();
  if (isActive !== undefined) params.set('is_active', String(isActive));
  const query = params.toString();
  return fetchJson(`/api/sla-rules${query ? `?${query}` : ''}`);
}

export async function getSLARule(id: string): Promise<SLARule> {
  return fetchJson(`/api/sla-rules/${id}`);
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return fetchJson('/api/sla-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSLARule(id: string, data: SLARuleUpdate): Promise<SLARule> {
  return fetchJson(`/api/sla-rules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSLARule(id: string): Promise<void> {
  await fetchJson(`/api/sla-rules/${id}`, { method: 'DELETE' });
}

// Service Requests
export async function getRequests(filters?: RequestFilters): Promise<PaginatedResponse<ServiceRequest>> {
  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.status?.length) params.set('status', filters.status.join(','));
  if (filters?.priority?.length) params.set('priority', filters.priority.join(','));
  if (filters?.category_id) params.set('category_id', filters.category_id);
  if (filters?.assignee_id) params.set('assignee_id', filters.assignee_id);
  if (filters?.requester_id) params.set('requester_id', filters.requester_id);
  if (filters?.sla_status?.length) params.set('sla_status', filters.sla_status.join(','));
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.page_size) params.set('page_size', String(filters.page_size));
  const query = params.toString();
  return fetchJson(`/api/requests${query ? `?${query}` : ''}`);
}

export async function getRequest(id: string): Promise<ServiceRequest> {
  return fetchJson(`/api/requests/${id}`);
}

export async function createRequest(data: ServiceRequestCreate): Promise<ServiceRequest> {
  return fetchJson('/api/requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(id: string, data: ServiceRequestUpdate): Promise<ServiceRequest> {
  return fetchJson(`/api/requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(id: string): Promise<void> {
  await fetchJson(`/api/requests/${id}`, { method: 'DELETE' });
}

export async function assignRequest(id: string, assigneeId: string): Promise<ServiceRequest> {
  return fetchJson(`/api/requests/${id}/assign?assignee_id=${assigneeId}`, {
    method: 'POST',
  });
}

export async function changeRequestStatus(id: string, status: RequestStatus): Promise<ServiceRequest> {
  return fetchJson(`/api/requests/${id}/status?status=${status}`, {
    method: 'POST',
  });
}

export async function getRequestActivity(id: string): Promise<ActivityLogEntry[]> {
  return fetchJson(`/api/requests/${id}/activity`);
}

// Bulk actions
export async function bulkAssignRequests(data: BulkAssignRequest): Promise<{ updated: number }> {
  return fetchJson('/api/requests/bulk/assign', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function bulkChangeStatus(data: BulkStatusChangeRequest): Promise<{ updated: number }> {
  return fetchJson('/api/requests/bulk/status', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function bulkChangePriority(data: BulkPriorityChangeRequest): Promise<{ updated: number }> {
  return fetchJson('/api/requests/bulk/priority', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Comments
export async function getComments(requestId: string): Promise<Comment[]> {
  return fetchJson(`/api/requests/${requestId}/comments`);
}

export async function createComment(requestId: string, data: CommentCreate): Promise<Comment> {
  return fetchJson(`/api/requests/${requestId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateComment(id: string, data: CommentUpdate): Promise<Comment> {
  return fetchJson(`/api/comments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteComment(id: string): Promise<void> {
  await fetchJson(`/api/comments/${id}`, { method: 'DELETE' });
}

// Attachments
export async function uploadAttachment(data: AttachmentCreate): Promise<Attachment> {
  return fetchJson('/api/attachments', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getAttachment(id: string): Promise<Attachment> {
  return fetchJson(`/api/attachments/${id}`);
}

export async function deleteAttachment(id: string): Promise<void> {
  await fetchJson(`/api/attachments/${id}`, { method: 'DELETE' });
}

// Notifications
export async function getNotifications(unreadOnly?: boolean): Promise<Notification[]> {
  const params = new URLSearchParams();
  if (unreadOnly) params.set('unread_only', 'true');
  const query = params.toString();
  return fetchJson(`/api/notifications${query ? `?${query}` : ''}`);
}

export async function markNotificationRead(id: string): Promise<Notification> {
  return fetchJson(`/api/notifications/${id}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead(): Promise<{ marked_read: number }> {
  return fetchJson('/api/notifications/read-all', { method: 'PUT' });
}

export async function getNotificationConfig(): Promise<NotificationConfiguration> {
  return fetchJson('/api/notification-rules');
}

export async function updateNotificationConfig(config: NotificationConfiguration): Promise<NotificationConfiguration> {
  return fetchJson('/api/notification-rules', {
    method: 'PUT',
    body: JSON.stringify(config),
  });
}

// Dashboard & Reports
export async function getDashboardStats(): Promise<DashboardStats> {
  return fetchJson('/api/dashboard/stats');
}

export async function getAgentStats(): Promise<AgentStats> {
  return fetchJson('/api/dashboard/agent-stats');
}

export async function getReportSummary(startDate?: string, endDate?: string): Promise<ReportData> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const query = params.toString();
  return fetchJson(`/api/reports/summary${query ? `?${query}` : ''}`);
}
