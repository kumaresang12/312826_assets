/**
 * API client for Planify
 */

import type {
  ProjectCreate,
  ProjectStats,
  ProjectUpdate,
  ProjectWithDetails,
  UserCreate,
  UserStats,
  UserUpdate,
  UserWithProjects,
} from "./types";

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
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// ---------- Projects ----------

export async function getProjects(search?: string): Promise<ProjectWithDetails[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<ProjectWithDetails[]>(`${BASE}/api/v1/projects${params}`);
}

export async function getProject(id: string): Promise<ProjectWithDetails> {
  return fetchJson<ProjectWithDetails>(`${BASE}/api/v1/projects/${id}`);
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithDetails> {
  return fetchJson<ProjectWithDetails>(`${BASE}/api/v1/projects`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  id: string,
  data: ProjectUpdate
): Promise<ProjectWithDetails> {
  return fetchJson<ProjectWithDetails>(`${BASE}/api/v1/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/v1/projects/${id}`, {
    method: "DELETE",
  });
}

export async function getProjectStats(): Promise<ProjectStats> {
  return fetchJson<ProjectStats>(`${BASE}/api/v1/projects/stats`);
}

// ---------- Users ----------

export async function getUsers(search?: string): Promise<UserWithProjects[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<UserWithProjects[]>(`${BASE}/api/v1/users${params}`);
}

export async function getUser(id: string): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/v1/users/${id}`);
}

export async function createUser(data: UserCreate): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/v1/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(
  id: string,
  data: UserUpdate
): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/v1/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  return fetchJson<void>(`${BASE}/api/v1/users/${id}`, {
    method: "DELETE",
  });
}

export async function updateUserProjects(
  id: string,
  projectIds: string[]
): Promise<UserWithProjects> {
  return fetchJson<UserWithProjects>(`${BASE}/api/v1/users/${id}/projects`, {
    method: "PUT",
    body: JSON.stringify(projectIds),
  });
}

export async function getUserStats(): Promise<UserStats> {
  return fetchJson<UserStats>(`${BASE}/api/v1/users/stats`);
}

export async function resendInvite(id: string): Promise<{ success: boolean }> {
  return fetchJson<{ success: boolean }>(`${BASE}/api/v1/users/${id}/resend-invite`, {
    method: "POST",
  });
}

export async function revokeInvite(id: string): Promise<{ success: boolean }> {
  return fetchJson<{ success: boolean }>(`${BASE}/api/v1/users/${id}/revoke-invite`, {
    method: "POST",
  });
}
