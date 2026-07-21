/* API client for Planify */

import type {
  ProjectWithDetails,
  ProjectCreate,
  ProjectUpdate,
  ProjectStats,
  ProjectAssignment,
  UserWithProjects,
  UserCreate,
  UserUpdate,
  UserStats,
  UserSummary,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || 'An error occurred');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// ============ PROJECTS ============

export async function getProjects(search?: string, status?: string): Promise<ProjectWithDetails[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (status) params.append('status', status);
  const query = params.toString();
  return request(`/api/v1/projects${query ? `?${query}` : ''}`);
}

export async function getProject(id: string): Promise<ProjectWithDetails> {
  return request(`/api/v1/projects/${id}`);
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithDetails> {
  return request('/api/v1/projects', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateProject(id: string, data: ProjectUpdate): Promise<ProjectWithDetails> {
  return request(`/api/v1/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return request(`/api/v1/projects/${id}`, {
    method: 'DELETE',
  });
}

export async function getProjectStats(): Promise<ProjectStats> {
  return request('/api/v1/stats/projects');
}

export async function getAvailableMembers(projectId: string, search?: string): Promise<UserSummary[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  const query = params.toString();
  return request(`/api/v1/projects/${projectId}/available-members${query ? `?${query}` : ''}`);
}

export async function addProjectMember(projectId: string, userId: string): Promise<void> {
  return request(`/api/v1/projects/${projectId}/members?user_id=${userId}`, {
    method: 'POST',
  });
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  return request(`/api/v1/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
}

// ============ USERS ============

export async function getUsers(search?: string, role?: string, status?: string): Promise<UserWithProjects[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (role) params.append('role', role);
  if (status) params.append('status', status);
  const query = params.toString();
  return request(`/api/v1/users${query ? `?${query}` : ''}`);
}

export async function getUser(id: string): Promise<UserWithProjects> {
  return request(`/api/v1/users/${id}`);
}

export async function createUser(data: UserCreate): Promise<UserWithProjects> {
  return request('/api/v1/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(id: string, data: UserUpdate): Promise<UserWithProjects> {
  return request(`/api/v1/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  return request(`/api/v1/users/${id}`, {
    method: 'DELETE',
  });
}

export async function resendInvite(id: string): Promise<void> {
  return request(`/api/v1/users/${id}/resend-invite`, {
    method: 'POST',
  });
}

export async function revokeInvite(id: string): Promise<void> {
  return request(`/api/v1/users/${id}/revoke-invite`, {
    method: 'POST',
  });
}

export async function getUserStats(): Promise<UserStats> {
  return request('/api/v1/stats/users');
}

export async function getUserProjectAssignments(userId: string): Promise<ProjectAssignment[]> {
  return request(`/api/v1/users/${userId}/project-assignments`);
}

export async function getAllProjectAssignments(): Promise<ProjectAssignment[]> {
  return request('/api/v1/project-assignments');
}

export async function updateUserProjects(userId: string, projectIds: string[]): Promise<void> {
  return request(`/api/v1/users/${userId}/projects`, {
    method: 'PUT',
    body: JSON.stringify({ project_ids: projectIds }),
  });
}
