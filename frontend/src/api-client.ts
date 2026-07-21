import type {
  UserListResponse,
  UserResponse,
  UserDetailResponse,
  UserStatsResponse,
  CreateUserRequest,
  UpdateUserRequest,
  SuccessResponse,
  ProjectResponse,
  ProjectDetailResponse,
  ProjectListResponse,
  CreateProjectRequest,
  UpdateProjectRequest,
} from './types';

export const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}

// User endpoints
export async function listUsers(params?: {
  search?: string;
  role?: 'admin' | 'member';
  status?: 'active' | 'pending';
  sort_by?: 'full_name' | 'email' | 'joined_at' | 'role';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}): Promise<UserListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.role) searchParams.set('role', params.role);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  const query = searchParams.toString();
  return request<UserListResponse>(`${API_BASE}/users${query ? `?${query}` : ''}`);
}

export async function getUser(userId: string): Promise<UserDetailResponse> {
  return request<UserDetailResponse>(`${API_BASE}/users/${userId}`);
}

export async function createUser(data: CreateUserRequest): Promise<UserResponse> {
  return request<UserResponse>(`${API_BASE}/users`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(userId: string, data: UpdateUserRequest): Promise<UserResponse> {
  return request<UserResponse>(`${API_BASE}/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return request<void>(`${API_BASE}/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function getUserStats(): Promise<UserStatsResponse> {
  return request<UserStatsResponse>(`${API_BASE}/users/stats`);
}

export async function resendUserInvite(userId: string): Promise<SuccessResponse> {
  return request<SuccessResponse>(`${API_BASE}/users/${userId}/resend-invite`, {
    method: 'POST',
  });
}

export async function revokeUserInvite(userId: string): Promise<void> {
  return request<void>(`${API_BASE}/users/${userId}/revoke-invite`, {
    method: 'POST',
  });
}

// Project endpoints
export async function listProjects(params?: {
  search?: string;
  status?: 'on_track' | 'at_risk' | 'planning' | 'overdue';
  sort_by?: 'name' | 'due_date' | 'created_at' | 'progress';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params?.order) searchParams.set('order', params.order);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  const query = searchParams.toString();
  return request<ProjectListResponse>(`${API_BASE}/projects${query ? `?${query}` : ''}`);
}

export async function getProject(projectId: string): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API_BASE}/projects/${projectId}`);
}

export async function createProject(data: CreateProjectRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateProject(projectId: string, data: UpdateProjectRequest): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}`, {
    method: 'DELETE',
  });
}

// Health check
export async function healthCheck(): Promise<{ status: string }> {
  return request<{ status: string }>(`${API_BASE}/health`);
}