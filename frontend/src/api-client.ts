import type {
  ProjectListResponse,
  ProjectStatsResponse,
  ProjectResponse,
  ProjectCreateInput,
  ProjectUpdateInput,
  UserListResponse,
  UserStatsResponse,
  UserResponse,
  UserCreateInput,
  UserUpdateInput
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
    throw new Error(error.detail || error.message || 'Request failed');
  }
  
  if (response.status === 204) {
    return null as T;
  }
  
  return response.json();
}

// Projects
export async function listProjects(params?: {
  search?: string;
  status?: string;
  sort_by?: string;
  order?: string;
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

export async function getProjectStats(): Promise<ProjectStatsResponse> {
  return request<ProjectStatsResponse>(`${API_BASE}/projects/stats`);
}

export async function getProject(projectId: string): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects/${projectId}`);
}

export async function createProject(data: ProjectCreateInput): Promise<ProjectResponse> {
  return request<ProjectResponse>(`${API_BASE}/projects`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateProject(projectId: string, data: ProjectUpdateInput): Promise<ProjectResponse> {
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

// Users
export async function listUsers(params?: {
  search?: string;
  role?: string;
  status?: string;
  sort_by?: string;
  order?: string;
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

export async function getUserStats(): Promise<UserStatsResponse> {
  return request<UserStatsResponse>(`${API_BASE}/users/stats`);
}

export async function getUser(userId: string): Promise<UserResponse> {
  return request<UserResponse>(`${API_BASE}/users/${userId}`);
}

export async function createUser(data: UserCreateInput): Promise<UserResponse> {
  return request<UserResponse>(`${API_BASE}/users`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(userId: string, data: UserUpdateInput): Promise<UserResponse> {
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

export async function resendUserInvite(userId: string): Promise<{ message: string; resend_count: number }> {
  return request<{ message: string; resend_count: number }>(`${API_BASE}/users/${userId}/resend-invite`, {
    method: 'POST',
  });
}

export async function revokeUserInvite(userId: string): Promise<void> {
  return request<void>(`${API_BASE}/users/${userId}/invitation`, {
    method: 'DELETE',
  });
}

// Project Members
export async function getProjectMembers(projectId: string): Promise<{ members: import('./types').ProjectMemberResponse[] }> {
  return request<{ members: import('./types').ProjectMemberResponse[] }>(`${API_BASE}/projects/${projectId}/members`);
}

export async function addProjectMember(projectId: string, userId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify({ user_id: userId }),
  });
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
}

// User Projects
export async function getUserProjects(userId: string): Promise<import('./types').UserProjectsResponse> {
  return request<import('./types').UserProjectsResponse>(`${API_BASE}/users/${userId}/projects`);
}

export async function updateUserProjects(userId: string, projectIds: string[]): Promise<import('./types').UserProjectsResponse> {
  return request<import('./types').UserProjectsResponse>(`${API_BASE}/users/${userId}/projects`, {
    method: 'PUT',
    body: JSON.stringify({ project_ids: projectIds }),
  });
}