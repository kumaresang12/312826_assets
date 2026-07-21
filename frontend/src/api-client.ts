/**
 * API client for Planify backend
 */

import type {
  Project,
  ProjectCreate,
  ProjectStats,
  ProjectUpdate,
  Task,
  TaskCreate,
  TaskUpdate,
  UserCreate,
  UserStats,
  UserUpdate,
  UserWithProjects,
} from "./types";

// Base URL for API calls - uses Vite's base URL
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Generic fetch wrapper with error handling
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error ${response.status}: ${errorText}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return null as T;
  }

  return response.json();
}

// ==================== Projects API ====================

export async function getProjects(search?: string): Promise<Project[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<Project[]>(`${BASE}/api/projects${params}`);
}

export async function getProject(projectId: string): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects/${projectId}`);
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  projectId: string,
  data: ProjectUpdate
): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects/${projectId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(projectId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/projects/${projectId}`, {
    method: "DELETE",
  });
}

export async function getProjectStats(): Promise<ProjectStats> {
  return fetchJson<ProjectStats>(`${BASE}/api/projects/stats`);
}

export async function getProjectTasks(projectId: string): Promise<Task[]> {
  return fetchJson<Task[]>(`${BASE}/api/projects/${projectId}/tasks`);
}

// ==================== Users API ====================

export async function getUsers(search?: string): Promise<UserWithProjects[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<UserWithProjects[]>(`${BASE}/api/users${params}`);
}

export async function getUser(userId: string): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/users/${userId}`);
}

export async function createUser(data: UserCreate): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function inviteUser(data: UserCreate): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/users/invite`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  userId: string,
  data: UserUpdate
): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/users/${userId}`, {
    method: "DELETE",
  });
}

export async function getUserStats(): Promise<UserStats> {
  return fetchJson<UserStats>(`${BASE}/api/users/stats`);
}

export async function resendInvite(userId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/users/${userId}/resend-invite`, {
    method: "POST",
  });
}

export async function revokeInvite(userId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/users/${userId}/revoke-invite`, {
    method: "DELETE",
  });
}

// ==================== Tasks API ====================

export async function getTasks(projectId?: string): Promise<Task[]> {
  const params = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  return fetchJson<Task[]>(`${BASE}/api/tasks${params}`);
}

export async function getTask(taskId: string): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks/${taskId}`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTask(
  taskId: string,
  data: TaskUpdate
): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks/${taskId}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/tasks/${taskId}`, {
    method: "DELETE",
  });
}
