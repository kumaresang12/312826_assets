/**
 * API client for Planify application
 */
import type {
  ProjectsListResponse,
  UsersListResponse,
  ProjectWithDetails,
  ProjectCreate,
  ProjectUpdate,
  User,
  UserWithDetails,
  UserCreate,
  UserUpdate,
  MemberSummary,
  ProjectMember,
  ProjectMemberCreate,
  TaskSummary,
  DashboardStats,
  ProjectStatus,
  UserStatus,
  UserRole,
  ProjectSummary,
} from './types';

// Base URL from Vite environment
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper for API requests
async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }

  return response.json();
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStats> {
  return apiFetch<DashboardStats>('/api/v1/dashboard/stats');
}

// Projects
export interface ListProjectsParams {
  search?: string;
  status?: ProjectStatus;
  page?: number;
  page_size?: number;
}

export async function listProjects(params?: ListProjectsParams): Promise<ProjectsListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  
  const query = searchParams.toString();
  return apiFetch<ProjectsListResponse>(`/api/v1/projects${query ? `?${query}` : ''}`);
}

export async function getProject(projectId: string): Promise<ProjectWithDetails> {
  return apiFetch<ProjectWithDetails>(`/api/v1/projects/${projectId}`);
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithDetails> {
  return apiFetch<ProjectWithDetails>('/api/v1/projects', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateProject(projectId: string, data: ProjectUpdate): Promise<ProjectWithDetails> {
  return apiFetch<ProjectWithDetails>(`/api/v1/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiFetch(`/api/v1/projects/${projectId}`, {
    method: 'DELETE',
  });
}

export async function getProjectMembers(projectId: string): Promise<MemberSummary[]> {
  return apiFetch<MemberSummary[]>(`/api/v1/projects/${projectId}/members`);
}

export async function addProjectMember(projectId: string, data: ProjectMemberCreate): Promise<ProjectMember> {
  return apiFetch<ProjectMember>(`/api/v1/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  await apiFetch(`/api/v1/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
}

export async function getProjectTaskSummary(projectId: string): Promise<TaskSummary> {
  return apiFetch<TaskSummary>(`/api/v1/projects/${projectId}/tasks/summary`);
}

// Users
export interface ListUsersParams {
  search?: string;
  status?: UserStatus;
  role?: UserRole;
  page?: number;
  page_size?: number;
}

export async function listUsers(params?: ListUsersParams): Promise<UsersListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.role) searchParams.set('role', params.role);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  
  const query = searchParams.toString();
  return apiFetch<UsersListResponse>(`/api/v1/users${query ? `?${query}` : ''}`);
}

export async function getUser(userId: string): Promise<UserWithDetails> {
  return apiFetch<UserWithDetails>(`/api/v1/users/${userId}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return apiFetch<User>('/api/v1/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return apiFetch<User>(`/api/v1/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  await apiFetch(`/api/v1/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function resendInvite(userId: string): Promise<void> {
  await apiFetch(`/api/v1/users/${userId}/resend-invite`, {
    method: 'POST',
  });
}

export async function revokeInvite(userId: string): Promise<void> {
  await apiFetch(`/api/v1/users/${userId}/revoke-invite`, {
    method: 'POST',
  });
}

export async function getUserProjects(userId: string): Promise<ProjectSummary[]> {
  return apiFetch<ProjectSummary[]>(`/api/v1/users/${userId}/projects`);
}
