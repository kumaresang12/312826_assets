/**
 * API client for the Service Request Tracker application.
 * All functions use fetch() and return typed responses.
 */

import type {
  LoginRequest,
  LoginResponse,
  User,
  UserRole,
  Category,
  CategoryCreate,
  CategoryUpdate,
  ServiceRequest,
  ServiceRequestCreate,
  ServiceRequestUpdate,
  ServiceRequestListResponse,
  Comment,
  CommentCreate,
  ActivityLog,
  DashboardStats,
  ReportsData,
  Settings,
  GeneralSettings,
  SLARule,
  SLARuleUpdate,
  NotificationSetting,
  RequestStatus,
  RequestPriority,
} from './types';

// Base URL for API calls - strips trailing slash
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper function for making API requests
async function apiRequest<T>(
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

  return response.json();
}

// --- Authentication ---
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// --- Users ---
export async function getUsers(role?: UserRole): Promise<User[]> {
  const params = role ? `?role=${role}` : '';
  return apiRequest<User[]>(`/api/users${params}`);
}

export async function getUser(userId: string): Promise<User> {
  return apiRequest<User>(`/api/users/${userId}`);
}

export async function updateUser(userId: string, updates: Record<string, unknown>): Promise<User> {
  return apiRequest<User>(`/api/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

// --- Categories ---
export async function getCategories(): Promise<Category[]> {
  return apiRequest<Category[]>('/api/categories');
}

export async function getCategory(categoryId: string): Promise<Category> {
  return apiRequest<Category>(`/api/categories/${categoryId}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return apiRequest<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(categoryId: string, data: CategoryUpdate): Promise<Category> {
  return apiRequest<Category>(`/api/categories/${categoryId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await apiRequest<{ message: string }>(`/api/categories/${categoryId}`, {
    method: 'DELETE',
  });
}

// --- Service Requests ---
export interface RequestListParams {
  status?: RequestStatus[];
  priority?: RequestPriority[];
  category?: string;
  search?: string;
  page?: number;
  per_page?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export async function getRequests(params: RequestListParams = {}): Promise<ServiceRequestListResponse> {
  const searchParams = new URLSearchParams();
  
  if (params.status && params.status.length > 0) {
    searchParams.set('status', params.status.join(','));
  }
  if (params.priority && params.priority.length > 0) {
    searchParams.set('priority', params.priority.join(','));
  }
  if (params.category) {
    searchParams.set('category', params.category);
  }
  if (params.search) {
    searchParams.set('search', params.search);
  }
  if (params.page) {
    searchParams.set('page', params.page.toString());
  }
  if (params.per_page) {
    searchParams.set('per_page', params.per_page.toString());
  }
  if (params.sort_by) {
    searchParams.set('sort_by', params.sort_by);
  }
  if (params.sort_order) {
    searchParams.set('sort_order', params.sort_order);
  }

  const query = searchParams.toString();
  return apiRequest<ServiceRequestListResponse>(`/api/requests${query ? '?' + query : ''}`);
}

export async function getRequest(requestId: string): Promise<ServiceRequest> {
  return apiRequest<ServiceRequest>(`/api/requests/${requestId}`);
}

export async function createRequest(data: ServiceRequestCreate): Promise<ServiceRequest> {
  return apiRequest<ServiceRequest>('/api/requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(requestId: string, data: ServiceRequestUpdate): Promise<ServiceRequest> {
  return apiRequest<ServiceRequest>(`/api/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function bulkUpdateRequests(
  requestIds: string[],
  updates: ServiceRequestUpdate
): Promise<{ updated: number; items: ServiceRequest[] }> {
  return apiRequest<{ updated: number; items: ServiceRequest[] }>('/api/requests/bulk-update', {
    method: 'POST',
    body: JSON.stringify({ req_ids: requestIds, updates }),
  });
}

// --- Comments ---
export async function getComments(requestId: string, includeInternal: boolean = true): Promise<Comment[]> {
  const params = includeInternal ? '' : '?include_internal=false';
  return apiRequest<Comment[]>(`/api/requests/${requestId}/comments${params}`);
}

export async function createComment(requestId: string, data: CommentCreate): Promise<Comment> {
  return apiRequest<Comment>(`/api/requests/${requestId}/comments`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// --- Activity Logs ---
export async function getActivityLogs(requestId: string): Promise<ActivityLog[]> {
  return apiRequest<ActivityLog[]>(`/api/requests/${requestId}/activity`);
}

// --- Dashboard ---
export async function getDashboardStats(): Promise<DashboardStats> {
  return apiRequest<DashboardStats>('/api/dashboard/stats');
}

// --- Reports ---
export interface ReportsParams {
  start_date?: string;
  end_date?: string;
}

export async function getReports(params: ReportsParams = {}): Promise<ReportsData> {
  const searchParams = new URLSearchParams();
  if (params.start_date) {
    searchParams.set('start_date', params.start_date);
  }
  if (params.end_date) {
    searchParams.set('end_date', params.end_date);
  }
  const query = searchParams.toString();
  return apiRequest<ReportsData>(`/api/reports${query ? '?' + query : ''}`);
}

// --- Settings ---
export async function getSettings(): Promise<Settings> {
  return apiRequest<Settings>('/api/settings');
}

export async function updateGeneralSettings(updates: Partial<GeneralSettings>): Promise<GeneralSettings> {
  return apiRequest<GeneralSettings>('/api/settings/general', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function updateSLARule(ruleId: string, updates: SLARuleUpdate): Promise<SLARule> {
  return apiRequest<SLARule>(`/api/settings/sla/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function updateNotification(notifId: string, updates: Partial<NotificationSetting>): Promise<NotificationSetting> {
  return apiRequest<NotificationSetting>(`/api/settings/notifications/${notifId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}
