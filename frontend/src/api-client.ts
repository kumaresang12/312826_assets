/**
 * API client for Planify backend
 */

import type {
  Project,
  ProjectCreate,
  ProjectsListResponse,
  ProjectUpdate,
  Task,
  TaskCreate,
  TaskUpdate,
  User,
  UserCreate,
  UsersListResponse,
  UserUpdate,
} from './types';

// Base URL for API calls - uses Vite's base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper for making API requests
async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || 'An error occurred');
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Projects API

export async function getProjects(search?: string): Promise<ProjectsListResponse> {
  const params = search ? `?search=${encodeURIComponent(search)}` : '';
  return request<ProjectsListResponse>(`/api/v1/projects${params}`);
}

export async function getProject(projectId: string): Promise<Project> {
  return request<Project>(`/api/v1/projects/${projectId}`);
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  return request<Project>('/api/v1/projects', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateProject(projectId: string, data: ProjectUpdate): Promise<Project> {
  return request<Project>(`/api/v1/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return request<void>(`/api/v1/projects/${projectId}`, {
    method: 'DELETE',
  });
}

export async function getProjectTasks(projectId: string): Promise<Task[]> {
  return request<Task[]>(`/api/v1/projects/${projectId}/tasks`);
}

// Users API

export async function getUsers(search?: string): Promise<UsersListResponse> {
  const params = search ? `?search=${encodeURIComponent(search)}` : '';
  return request<UsersListResponse>(`/api/v1/users${params}`);
}

export async function getUser(userId: string): Promise<User> {
  return request<User>(`/api/v1/users/${userId}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return request<User>('/api/v1/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return request<User>(`/api/v1/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return request<void>(`/api/v1/users/${userId}`, {
    method: 'DELETE',
  });
}

export async function resendInvite(userId: string): Promise<void> {
  return request<void>(`/api/v1/users/${userId}/resend-invite`, {
    method: 'POST',
  });
}

export async function revokeInvite(userId: string): Promise<void> {
  return request<void>(`/api/v1/users/${userId}/revoke-invite`, {
    method: 'POST',
  });
}

// Tasks API

export async function createTask(data: TaskCreate): Promise<Task> {
  return request<Task>('/api/v1/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTask(taskId: string, data: TaskUpdate): Promise<Task> {
  return request<Task>(`/api/v1/tasks/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  return request<void>(`/api/v1/tasks/${taskId}`, {
    method: 'DELETE',
  });
}
