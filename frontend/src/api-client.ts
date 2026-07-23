/**
 * API client for Service Request Tracker
 */

import type {
  User,
  UserLogin,
  UserLoginResponse,
  UserInvite,
  UserRole,
  Category,
  CategoryCreate,
  SubCategoryCreate,
  SLARule,
  SLARuleCreate,
  ServiceRequest,
  ServiceRequestDetail,
  ServiceRequestCreate,
  ServiceRequestUpdate,
  Comment,
  CommentCreate,
  BulkStatusChange,
  BulkAssign,
  BulkPriorityChange,
  BulkActionResult,
  ReportData,
  GeneralSettings,
  NotificationPreferences,
  Notification,
  PaginatedResponse,
  RequestFilters,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// ==================== Auth ====================

export async function login(credentials: UserLogin): Promise<UserLoginResponse> {
  return fetchApi<UserLoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function logout(): Promise<void> {
  await fetchApi('/api/auth/logout', { method: 'POST' });
}

// ==================== Users ====================

export async function getUsers(
  role?: UserRole,
  isActive?: boolean
): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (isActive !== undefined) params.set('is_active', String(isActive));
  const query = params.toString();
  return fetchApi<User[]>(`/api/users${query ? `?${query}` : ''}`);
}

export async function getUser(userId: string): Promise<User> {
  return fetchApi<User>(`/api/users/${userId}`);
}

export async function getAgents(): Promise<User[]> {
  return fetchApi<User[]>('/api/agents');
}

export async function inviteUser(data: UserInvite): Promise<User> {
  return fetchApi<User>('/api/users/invite', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  userId: string,
  role?: UserRole,
  isActive?: boolean
): Promise<User> {
  const params = new URLSearchParams();
  if (role) params.set('role', role);
  if (isActive !== undefined) params.set('is_active', String(isActive));
  return fetchApi<User>(`/api/users/${userId}?${params.toString()}`, {
    method: 'PATCH',
  });
}

// ==================== Categories ====================

export async function getCategories(includeInactive = false): Promise<Category[]> {
  const params = includeInactive ? '?include_inactive=true' : '';
  return fetchApi<Category[]>(`/api/categories${params}`);
}

export async function getCategory(categoryId: string): Promise<Category> {
  return fetchApi<Category>(`/api/categories/${categoryId}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchApi<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(
  categoryId: string,
  name?: string,
  isActive?: boolean
): Promise<Category> {
  const params = new URLSearchParams();
  if (name) params.set('name', name);
  if (isActive !== undefined) params.set('is_active', String(isActive));
  return fetchApi<Category>(`/api/categories/${categoryId}?${params.toString()}`, {
    method: 'PATCH',
  });
}

export async function createSubCategory(data: SubCategoryCreate): Promise<{ id: string; name: string; category_id: string }> {
  return fetchApi('/api/subcategories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== SLA Rules ====================

export async function getSLARules(): Promise<SLARule[]> {
  return fetchApi<SLARule[]>('/api/sla-rules');
}

export async function getSLARule(ruleId: string): Promise<SLARule> {
  return fetchApi<SLARule>(`/api/sla-rules/${ruleId}`);
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return fetchApi<SLARule>('/api/sla-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== Service Requests ====================

export async function getRequests(
  filters?: RequestFilters
): Promise<PaginatedResponse<ServiceRequest>> {
  const params = new URLSearchParams();
  
  if (filters) {
    if (filters.status && filters.status.length > 0) {
      params.set('status', filters.status.join(','));
    }
    if (filters.priority && filters.priority.length > 0) {
      params.set('priority', filters.priority.join(','));
    }
    if (filters.category_id) params.set('category_id', filters.category_id);
    if (filters.assignee_id) params.set('assignee_id', filters.assignee_id);
    if (filters.requester_id) params.set('requester_id', filters.requester_id);
    if (filters.date_from) params.set('date_from', filters.date_from);
    if (filters.date_to) params.set('date_to', filters.date_to);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.page_size) params.set('page_size', String(filters.page_size));
    if (filters.sort_by) params.set('sort_by', filters.sort_by);
    if (filters.sort_order) params.set('sort_order', filters.sort_order);
  }
  
  const query = params.toString();
  return fetchApi<PaginatedResponse<ServiceRequest>>(`/api/requests${query ? `?${query}` : ''}`);
}

export async function getRequestDetail(requestId: string): Promise<ServiceRequestDetail> {
  return fetchApi<ServiceRequestDetail>(`/api/requests/${requestId}`);
}

export async function createRequest(
  data: ServiceRequestCreate,
  requesterId: string
): Promise<ServiceRequest> {
  return fetchApi<ServiceRequest>(`/api/requests?requester_id=${requesterId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: ServiceRequestUpdate,
  updatedById: string
): Promise<ServiceRequest> {
  return fetchApi<ServiceRequest>(
    `/api/requests/${requestId}?updated_by_id=${updatedById}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    }
  );
}

// ==================== Bulk Actions ====================

export async function bulkChangeStatus(
  data: BulkStatusChange,
  updatedById: string
): Promise<BulkActionResult> {
  return fetchApi<BulkActionResult>(
    `/api/requests/bulk/status?updated_by_id=${updatedById}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

export async function bulkAssign(
  data: BulkAssign,
  updatedById: string
): Promise<BulkActionResult> {
  return fetchApi<BulkActionResult>(
    `/api/requests/bulk/assign?updated_by_id=${updatedById}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

export async function bulkChangePriority(
  data: BulkPriorityChange,
  updatedById: string
): Promise<BulkActionResult> {
  return fetchApi<BulkActionResult>(
    `/api/requests/bulk/priority?updated_by_id=${updatedById}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

// ==================== Comments ====================

export async function getComments(
  requestId: string,
  includeInternal = false
): Promise<Comment[]> {
  const params = includeInternal ? '?include_internal=true' : '';
  return fetchApi<Comment[]>(`/api/requests/${requestId}/comments${params}`);
}

export async function createComment(
  requestId: string,
  data: CommentCreate,
  authorId: string
): Promise<Comment> {
  return fetchApi<Comment>(
    `/api/requests/${requestId}/comments?author_id=${authorId}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

// ==================== Notifications ====================

export async function getNotifications(
  userId: string,
  unreadOnly = false
): Promise<Notification[]> {
  const params = new URLSearchParams();
  params.set('user_id', userId);
  if (unreadOnly) params.set('unread_only', 'true');
  return fetchApi<Notification[]>(`/api/notifications?${params.toString()}`);
}

export async function markNotificationRead(notificationId: string): Promise<Notification> {
  return fetchApi<Notification>(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}

export async function markAllNotificationsRead(userId: string): Promise<{ marked_read: number }> {
  return fetchApi(`/api/notifications/mark-all-read?user_id=${userId}`, {
    method: 'POST',
  });
}

// ==================== Reports ====================

export async function getReports(
  dateFrom?: string,
  dateTo?: string,
  agentId?: string
): Promise<ReportData> {
  const params = new URLSearchParams();
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  if (agentId) params.set('agent_id', agentId);
  const query = params.toString();
  return fetchApi<ReportData>(`/api/reports${query ? `?${query}` : ''}`);
}

// ==================== Settings ====================

export async function getGeneralSettings(): Promise<GeneralSettings> {
  return fetchApi<GeneralSettings>('/api/settings/general');
}

export async function updateGeneralSettings(settings: GeneralSettings): Promise<GeneralSettings> {
  return fetchApi<GeneralSettings>('/api/settings/general', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
  return fetchApi<NotificationPreferences>(`/api/settings/notifications/${userId}`);
}

export async function updateNotificationPreferences(
  userId: string,
  prefs: NotificationPreferences
): Promise<NotificationPreferences> {
  return fetchApi<NotificationPreferences>(`/api/settings/notifications/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(prefs),
  });
}

// ==================== Health ====================

export async function healthCheck(): Promise<{ status: string; service: string; version: string }> {
  return fetchApi('/api/health');
}
