/**
 * API client for Planify application.
 * Uses fetch() for all HTTP requests.
 */

import type {
  ProjectsListResponse,
  UsersListResponse,
  ProjectWithDetails,
  Project,
  ProjectCreate,
  ProjectUpdate,
  UserWithDetails,
  User,
  UserCreate,
  UserUpdate,
  UserProjectAssignment,
  TaskSummary,
  HealthResponse,
} from './types';

// Base URL from Vite - matches backend BASE_PATH
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// ============ HEALTH ============

export async function healthCheck(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

// ============ PROJECTS ============

export async function getProjects(search?: string): Promise<ProjectsListResponse> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  const query = params.toString();
  const res = await fetch(`${BASE}/api/projects${query ? `?${query}` : ''}`);
  if (!res.ok) throw new Error('Failed to fetch projects');
  return res.json();
}

export async function getProject(projectId: string): Promise<ProjectWithDetails> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`);
  if (!res.ok) throw new Error('Failed to fetch project');
  return res.json();
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${BASE}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create project');
  return res.json();
}

export async function updateProject(projectId: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update project');
  return res.json();
}

export async function deleteProject(projectId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete project');
}

export async function getProjectTaskSummary(projectId: string): Promise<TaskSummary> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/tasks/summary`);
  if (!res.ok) throw new Error('Failed to fetch task summary');
  return res.json();
}

export async function addProjectMember(projectId: string, userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/members?user_id=${userId}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to add member');
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/members/${userId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove member');
}

// ============ USERS ============

export async function getUsers(search?: string): Promise<UsersListResponse> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  const query = params.toString();
  const res = await fetch(`${BASE}/api/users${query ? `?${query}` : ''}`);
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}

export async function getUser(userId: string): Promise<UserWithDetails> {
  const res = await fetch(`${BASE}/api/users/${userId}`);
  if (!res.ok) throw new Error('Failed to fetch user');
  return res.json();
}

export async function createUser(data: UserCreate): Promise<User> {
  const res = await fetch(`${BASE}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to create user' }));
    throw new Error(error.detail || 'Failed to create user');
  }
  return res.json();
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update user');
  return res.json();
}

export async function deleteUser(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete user');
}

export async function resendInvite(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}/resend-invite`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to resend invite');
}

export async function revokeInvite(userId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}/revoke-invite`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to revoke invite');
}

export async function getUserProjects(userId: string): Promise<{ project_ids: string[] }> {
  const res = await fetch(`${BASE}/api/users/${userId}/projects`);
  if (!res.ok) throw new Error('Failed to fetch user projects');
  return res.json();
}

export async function updateUserProjects(userId: string, data: UserProjectAssignment): Promise<void> {
  const res = await fetch(`${BASE}/api/users/${userId}/projects`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update user projects');
}
