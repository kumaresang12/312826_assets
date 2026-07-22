/**
 * API client for Service Request Tracker
 */

import type {
  AgentPerformance,
  BulkOperation,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Comment,
  CommentCreate,
  CommentUpdate,
  DashboardData,
  GeneralSettings,
  HealthCheck,
  KPIStats,
  LoginRequest,
  LoginResponse,
  Notification,
  NotificationSettings,
  ReportSummary,
  RequestCreate,
  RequestFilters,
  RequestUpdate,
  RequestsByCategory,
  ServiceRequest,
  ServiceRequestDetail,
  SLARule,
  SLARuleCreate,
  SLARuleUpdate,
  User,
  UserCreate,
  UserRole,
  UserUpdate,
  VolumeByWeek,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Health check
export async function healthCheck(): Promise<HealthCheck> {
  return request<HealthCheck>('/api/health');
}

// Auth
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getCurrentUser(userId: string): Promise<User> {
  return request<User>(`/api/auth/me?userId=${userId}`);
}

// Dashboard
export async function getDashboard(
  userId?: string,
  role?: UserRole
): Promise<DashboardData> {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (role) params.append('role', role);
  const query = params.toString();
  return request<DashboardData>(`/api/dashboard${query ? `?${query}` : ''}`);
}

export async function getDashboardKPIs(
  userId?: string,
  role?: UserRole
): Promise<KPIStats> {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (role) params.append('role', role);
  const query = params.toString();
  return request<KPIStats>(`/api/dashboard/kpis${query ? `?${query}` : ''}`);
}

// Requests
export async function getRequests(
  filters: RequestFilters = {},
  userId?: string,
  role?: UserRole
): Promise<ServiceRequest[]> {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (role) params.append('role', role);
  if (filters.status?.length) params.append('status', filters.status.join(','));
  if (filters.priority?.length) params.append('priority', filters.priority.join(','));
  if (filters.category_id) params.append('categoryId', filters.category_id);
  if (filters.search) params.append('search', filters.search);
  if (filters.assignee_id) params.append('assigneeId', filters.assignee_id);
  if (filters.page) params.append('page', String(filters.page));
  if (filters.page_size) params.append('pageSize', String(filters.page_size));
  const query = params.toString();
  return request<ServiceRequest[]>(`/api/requests${query ? `?${query}` : ''}`);
}

export async function getRequest(
  requestId: string,
  userId?: string,
  role?: UserRole
): Promise<ServiceRequestDetail> {
  const params = new URLSearchParams();
  if (userId) params.append('userId', userId);
  if (role) params.append('role', role);
  const query = params.toString();
  return request<ServiceRequestDetail>(
    `/api/requests/${requestId}${query ? `?${query}` : ''}`
  );
}

export async function createRequest(
  data: RequestCreate,
  userId: string
): Promise<ServiceRequest> {
  return request<ServiceRequest>(`/api/requests?userId=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate,
  userId: string
): Promise<ServiceRequest> {
  return request<ServiceRequest>(`/api/requests/${requestId}?userId=${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(requestId: string, userId: string): Promise<void> {
  return request<void>(`/api/requests/${requestId}?userId=${userId}`, {
    method: 'DELETE',
  });
}

export async function bulkOperation(
  data: BulkOperation,
  userId: string
): Promise<{ updated: number }> {
  return request<{ updated: number }>(`/api/requests/bulk?userId=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Comments
export async function getComments(
  requestId: string,
  role?: UserRole
): Promise<Comment[]> {
  const params = new URLSearchParams();
  if (role) params.append('role', role);
  const query = params.toString();
  return request<Comment[]>(
    `/api/requests/${requestId}/comments${query ? `?${query}` : ''}`
  );
}

export async function createComment(
  requestId: string,
  data: CommentCreate,
  userId: string
): Promise<Comment> {
  return request<Comment>(
    `/api/requests/${requestId}/comments?userId=${userId}`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

export async function updateComment(
  requestId: string,
  commentId: string,
  data: CommentUpdate,
  userId: string
): Promise<Comment> {
  return request<Comment>(
    `/api/requests/${requestId}/comments/${commentId}?userId=${userId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    }
  );
}

export async function deleteComment(
  requestId: string,
  commentId: string,
  userId: string
): Promise<void> {
  return request<void>(
    `/api/requests/${requestId}/comments/${commentId}?userId=${userId}`,
    {
      method: 'DELETE',
    }
  );
}

// Categories
export async function getCategories(
  parentId?: string,
  activeOnly?: boolean
): Promise<Category[]> {
  const params = new URLSearchParams();
  if (parentId) params.append('parentId', parentId);
  if (activeOnly !== undefined) params.append('activeOnly', String(activeOnly));
  const query = params.toString();
  return request<Category[]>(`/api/categories${query ? `?${query}` : ''}`);
}

export async function getCategory(categoryId: string): Promise<Category> {
  return request<Category>(`/api/categories/${categoryId}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return request<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(
  categoryId: string,
  data: CategoryUpdate
): Promise<Category> {
  return request<Category>(`/api/categories/${categoryId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  return request<void>(`/api/categories/${categoryId}`, {
    method: 'DELETE',
  });
}

// SLA Rules
export async function getSLARules(activeOnly?: boolean): Promise<SLARule[]> {
  const params = new URLSearchParams();
  if (activeOnly !== undefined) params.append('activeOnly', String(activeOnly));
  const query = params.toString();
  return request<SLARule[]>(`/api/sla-rules${query ? `?${query}` : ''}`);
}

export async function getSLARule(ruleId: string): Promise<SLARule> {
  return request<SLARule>(`/api/sla-rules/${ruleId}`);
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return request<SLARule>('/api/sla-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSLARule(
  ruleId: string,
  data: SLARuleUpdate
): Promise<SLARule> {
  return request<SLARule>(`/api/sla-rules/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteSLARule(ruleId: string): Promise<void> {
  return request<void>(`/api/sla-rules/${ruleId}`, {
    method: 'DELETE',
  });
}

// Users
export async function getUsers(
  role?: UserRole,
  status?: string
): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.append('role', role);
  if (status) params.append('status', status);
  const query = params.toString();
  return request<User[]>(`/api/users${query ? `?${query}` : ''}`);
}

export async function getUser(userId: string): Promise<User> {
  return request<User>(`/api/users/${userId}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return request<User>('/api/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  userId: string,
  data: UserUpdate
): Promise<User> {
  return request<User>(`/api/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return request<void>(`/api/users/${userId}`, {
    method: 'DELETE',
  });
}

// Reports
export async function getReportSummary(
  startDate?: string,
  endDate?: string
): Promise<ReportSummary> {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  const query = params.toString();
  return request<ReportSummary>(`/api/reports/summary${query ? `?${query}` : ''}`);
}

export async function getVolumeByWeek(): Promise<VolumeByWeek[]> {
  return request<VolumeByWeek[]>('/api/reports/volume');
}

export async function getRequestsByCategory(): Promise<RequestsByCategory[]> {
  return request<RequestsByCategory[]>('/api/reports/by-category');
}

export async function getAgentPerformance(): Promise<AgentPerformance[]> {
  return request<AgentPerformance[]>('/api/reports/performance');
}

// Notifications
export async function getNotifications(
  userId: string,
  unreadOnly?: boolean
): Promise<Notification[]> {
  const params = new URLSearchParams();
  params.append('userId', userId);
  if (unreadOnly) params.append('unreadOnly', 'true');
  return request<Notification[]>(`/api/notifications?${params.toString()}`);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  return request<void>(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}

// Settings
export async function getGeneralSettings(): Promise<GeneralSettings> {
  return request<GeneralSettings>('/api/settings/general');
}

export async function updateGeneralSettings(
  settings: GeneralSettings
): Promise<GeneralSettings> {
  return request<GeneralSettings>('/api/settings/general', {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
}

export async function getNotificationSettings(): Promise<NotificationSettings> {
  return request<NotificationSettings>('/api/settings/notifications');
}

export async function updateNotificationSettings(
  settings: NotificationSettings
): Promise<NotificationSettings> {
  return request<NotificationSettings>('/api/settings/notifications', {
    method: 'PATCH',
    body: JSON.stringify(settings),
  });
}
