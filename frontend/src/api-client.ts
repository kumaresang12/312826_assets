/**
 * API client functions for the Project Management API.
 */

import type {
  ProjectListResponse,
  ProjectDetailResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  MemberListResponse,
  MemberResponse,
  AddMemberRequest,
  UserListResponse,
  NotificationListResponse,
  NotificationResponse,
  HealthResponse,
  ProjectStatus,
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
    return undefined as T;
  }

  return response.json();
}

export async function healthCheck(): Promise<HealthResponse> {
  return request<HealthResponse>(`${BASE}/health`);
}

export interface ListProjectsParams {
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'status' | 'due_date' | 'progress' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  search?: string;
  status?: ProjectStatus;
}

export async function listProjects(params: ListProjectsParams = {}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.page_size) searchParams.set('page_size', String(params.page_size));
  if (params.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params.order) searchParams.set('order', params.order);
  if (params.search) searchParams.set('search', params.search);
  if (params.status) searchParams.set('status', params.status);

  const queryString = searchParams.toString();
  const url = `${API_BASE}/projects${queryString ? `?${queryString}` : ''}`;
  return request<ProjectListResponse>(url);
}

export async function createProject(data: ProjectCreateRequest): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API_BASE}/projects`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getProject(id: string): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API_BASE}/projects/${id}`);
}

export async function updateProject(id: string, data: ProjectUpdateRequest): Promise<ProjectDetailResponse> {
  return request<ProjectDetailResponse>(`${API_BASE}/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${id}`, {
    method: 'DELETE',
  });
}

export async function listProjectMembers(projectId: string): Promise<MemberListResponse> {
  return request<MemberListResponse>(`${API_BASE}/projects/${projectId}/members`);
}

export async function addProjectMember(projectId: string, data: AddMemberRequest): Promise<MemberResponse> {
  return request<MemberResponse>(`${API_BASE}/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function removeProjectMember(projectId: string, memberId: string): Promise<void> {
  return request<void>(`${API_BASE}/projects/${projectId}/members/${memberId}`, {
    method: 'DELETE',
  });
}

export async function searchTenantUsers(
  tenantId: string,
  params: { search?: string; limit?: number } = {}
): Promise<UserListResponse> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set('search', params.search);
  if (params.limit) searchParams.set('limit', String(params.limit));

  const queryString = searchParams.toString();
  const url = `${API_BASE}/tenants/${tenantId}/users${queryString ? `?${queryString}` : ''}`;
  return request<UserListResponse>(url);
}

export async function listNotifications(
  params: { unread_only?: boolean; limit?: number } = {}
): Promise<NotificationListResponse> {
  const searchParams = new URLSearchParams();
  if (params.unread_only) searchParams.set('unread_only', 'true');
  if (params.limit) searchParams.set('limit', String(params.limit));

  const queryString = searchParams.toString();
  const url = `${API_BASE}/notifications${queryString ? `?${queryString}` : ''}`;
  return request<NotificationListResponse>(url);
}

export async function markNotificationRead(notificationId: string): Promise<NotificationResponse> {
  return request<NotificationResponse>(`${API_BASE}/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}