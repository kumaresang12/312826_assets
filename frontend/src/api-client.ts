/**
 * API client for Service Desk backend
 */

import type {
  Agent,
  BulkAssignUpdate,
  BulkStatusUpdate,
  Category,
  CategoryCreate,
  CategoryDistribution,
  Comment,
  CommentCreate,
  GeneralSettings,
  KPIMetrics,
  LoginRequest,
  LoginResponse,
  Notification,
  RequestFilters,
  RequestTrend,
  ServiceRequest,
  ServiceRequestCreate,
  ServiceRequestSummary,
  ServiceRequestUpdate,
  SLARule,
  SLARuleCreate,
  StatusDistribution,
  AgentPerformance,
  ReportData,
  User,
  UserRole,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper function for API calls
async function apiCall<T>(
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
    throw new Error(error.detail || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Auth API
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return apiCall<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await apiCall<{ message: string }>('/api/auth/logout', {
    method: 'POST',
  });
}

// User API
export async function getUsers(role?: UserRole): Promise<User[]> {
  const params = role ? `?role=${role}` : '';
  return apiCall<User[]>(`/api/users${params}`);
}

export async function getUser(userId: string): Promise<User> {
  return apiCall<User>(`/api/users/${userId}`);
}

// Agent API
export async function getAgents(): Promise<Agent[]> {
  return apiCall<Agent[]>('/api/agents');
}

export async function getAgent(agentId: string): Promise<Agent> {
  return apiCall<Agent>(`/api/agents/${agentId}`);
}

// Category API
export async function getCategories(): Promise<Category[]> {
  return apiCall<Category[]>('/api/categories');
}

export async function getCategory(categoryId: string): Promise<Category> {
  return apiCall<Category>(`/api/categories/${categoryId}`);
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return apiCall<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCategory(
  categoryId: string,
  data: Partial<CategoryCreate>
): Promise<Category> {
  return apiCall<Category>(`/api/categories/${categoryId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await apiCall<{ message: string }>(`/api/categories/${categoryId}`, {
    method: 'DELETE',
  });
}

// Request API
export async function getRequests(filters?: RequestFilters): Promise<ServiceRequestSummary[]> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
  }
  const queryString = params.toString();
  return apiCall<ServiceRequestSummary[]>(`/api/requests${queryString ? `?${queryString}` : ''}`);
}

export async function getRequestCount(filters?: RequestFilters): Promise<{ total: number }> {
  const params = new URLSearchParams();
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && key !== 'page' && key !== 'page_size') {
        params.append(key, String(value));
      }
    });
  }
  const queryString = params.toString();
  return apiCall<{ total: number }>(`/api/requests/count${queryString ? `?${queryString}` : ''}`);
}

export async function getRequest(requestId: string): Promise<ServiceRequest> {
  return apiCall<ServiceRequest>(`/api/requests/${requestId}`);
}

export async function createRequest(
  data: ServiceRequestCreate,
  requesterId: string
): Promise<ServiceRequest> {
  return apiCall<ServiceRequest>(`/api/requests?requester_id=${requesterId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: ServiceRequestUpdate,
  userId: string
): Promise<ServiceRequest> {
  return apiCall<ServiceRequest>(`/api/requests/${requestId}?user_id=${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteRequest(requestId: string): Promise<void> {
  await apiCall<{ message: string }>(`/api/requests/${requestId}`, {
    method: 'DELETE',
  });
}

// Bulk actions
export async function bulkUpdateStatus(
  data: BulkStatusUpdate,
  userId: string
): Promise<ServiceRequest[]> {
  return apiCall<ServiceRequest[]>(`/api/requests/bulk/status?user_id=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function bulkAssign(
  data: BulkAssignUpdate,
  userId: string
): Promise<ServiceRequest[]> {
  return apiCall<ServiceRequest[]>(`/api/requests/bulk/assign?user_id=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Comment API
export async function getComments(
  requestId: string,
  includeInternal: boolean = true
): Promise<Comment[]> {
  return apiCall<Comment[]>(`/api/requests/${requestId}/comments?include_internal=${includeInternal}`);
}

export async function addComment(
  requestId: string,
  data: CommentCreate,
  userId: string
): Promise<Comment> {
  return apiCall<Comment>(`/api/requests/${requestId}/comments?user_id=${userId}`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// SLA API
export async function getSLARules(): Promise<SLARule[]> {
  return apiCall<SLARule[]>('/api/sla-rules');
}

export async function createSLARule(data: SLARuleCreate): Promise<SLARule> {
  return apiCall<SLARule>('/api/sla-rules', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSLARule(
  ruleId: string,
  data: SLARuleCreate
): Promise<SLARule> {
  return apiCall<SLARule>(`/api/sla-rules/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Notification API
export async function getNotifications(userId: string): Promise<Notification[]> {
  return apiCall<Notification[]>(`/api/notifications?user_id=${userId}`);
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await apiCall<{ message: string }>(`/api/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}

// Settings API
export async function getSettings(): Promise<GeneralSettings> {
  return apiCall<GeneralSettings>('/api/settings');
}

export async function updateSettings(data: Partial<GeneralSettings>): Promise<GeneralSettings> {
  const params = new URLSearchParams();
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) {
      params.append(key, String(value));
    }
  });
  return apiCall<GeneralSettings>(`/api/settings?${params.toString()}`, {
    method: 'PATCH',
  });
}

// Reports API
export async function getKPIs(startDate?: string, endDate?: string): Promise<KPIMetrics> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const queryString = params.toString();
  return apiCall<KPIMetrics>(`/api/reports/kpis${queryString ? `?${queryString}` : ''}`);
}

export async function getStatusDistribution(): Promise<StatusDistribution[]> {
  return apiCall<StatusDistribution[]>('/api/reports/status-distribution');
}

export async function getCategoryDistribution(): Promise<CategoryDistribution[]> {
  return apiCall<CategoryDistribution[]>('/api/reports/category-distribution');
}

export async function getRequestTrends(days: number = 7): Promise<RequestTrend[]> {
  return apiCall<RequestTrend[]>(`/api/reports/trends?days=${days}`);
}

export async function getAgentPerformance(): Promise<AgentPerformance[]> {
  return apiCall<AgentPerformance[]>('/api/reports/agent-performance');
}

export async function getFullReport(startDate?: string, endDate?: string): Promise<ReportData> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const queryString = params.toString();
  return apiCall<ReportData>(`/api/reports${queryString ? `?${queryString}` : ''}`);
}
