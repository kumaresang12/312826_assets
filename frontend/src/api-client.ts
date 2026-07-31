/**
 * API client for Planify backend
 */
import type {
  User,
  UserCreate,
  UserUpdate,
  UserListResponse,
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  Task,
  TaskCreate,
  TaskUpdate,
} from "./types";

// Base URL for API calls - reads from Vite's injected base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// ============== Users API ==============

export async function getUsers(search?: string): Promise<UserListResponse> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString();
  return fetchJson<UserListResponse>(`${BASE}/api/users${query ? `?${query}` : ""}`);
}

export async function getUser(id: string): Promise<User> {
  return fetchJson<User>(`${BASE}/api/users/${id}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJson<User>(`${BASE}/api/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(id: string, data: UserUpdate): Promise<User> {
  return fetchJson<User>(`${BASE}/api/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/users/${id}`, {
    method: "DELETE",
  });
}

export async function resendInvite(id: string): Promise<{ message: string }> {
  return fetchJson<{ message: string }>(`${BASE}/api/users/${id}/resend-invite`, {
    method: "POST",
  });
}

export async function revokeInvite(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/users/${id}/revoke-invite`, {
    method: "POST",
  });
}

export async function updateUserProjects(id: string, projectIds: string[]): Promise<User> {
  return fetchJson<User>(`${BASE}/api/users/${id}/projects`, {
    method: "PUT",
    body: JSON.stringify(projectIds),
  });
}

// ============== Projects API ==============

export async function getProjects(search?: string): Promise<ProjectListResponse> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString();
  return fetchJson<ProjectListResponse>(`${BASE}/api/projects${query ? `?${query}` : ""}`);
}

export async function getProject(id: string): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects/${id}`);
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(id: string, data: ProjectUpdate): Promise<Project> {
  return fetchJson<Project>(`${BASE}/api/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/projects/${id}`, {
    method: "DELETE",
  });
}

export async function addProjectMember(projectId: string, userId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/projects/${projectId}/members/${userId}`, {
    method: "POST",
  });
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  });
}

// ============== Tasks API ==============

export async function getTasks(projectId?: string): Promise<Task[]> {
  const params = new URLSearchParams();
  if (projectId) params.set("project_id", projectId);
  const query = params.toString();
  return fetchJson<Task[]>(`${BASE}/api/tasks${query ? `?${query}` : ""}`);
}

export async function getTask(id: string): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks/${id}`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return fetchJson<Task>(`${BASE}/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/tasks/${id}`, {
    method: "DELETE",
  });
}
