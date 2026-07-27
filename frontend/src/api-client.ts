/**
 * API client for AIRE Worklist
 */
import type {
  ProjectCreate,
  ProjectStats,
  ProjectUpdate,
  ProjectWithDetails,
  User,
  UserCreate,
  UserStats,
  UserUpdate,
  UserWithProjects,
} from "./types";

// Base URL for API calls — strips trailing slash from Vite's base URL
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ========== Projects API ==========

export async function getProjects(search?: string): Promise<ProjectWithDetails[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString();
  const url = `${BASE}/api/projects${query ? `?${query}` : ""}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch projects");
  return response.json();
}

export async function getProjectStats(): Promise<ProjectStats> {
  const response = await fetch(`${BASE}/api/projects/stats`);
  if (!response.ok) throw new Error("Failed to fetch project stats");
  return response.json();
}

export async function getProject(id: string): Promise<ProjectWithDetails> {
  const response = await fetch(`${BASE}/api/projects/${id}`);
  if (!response.ok) throw new Error("Failed to fetch project");
  return response.json();
}

export async function createProject(data: ProjectCreate): Promise<ProjectWithDetails> {
  const response = await fetch(`${BASE}/api/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create project");
  return response.json();
}

export async function updateProject(id: string, data: ProjectUpdate): Promise<ProjectWithDetails> {
  const response = await fetch(`${BASE}/api/projects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update project");
  return response.json();
}

export async function deleteProject(id: string): Promise<void> {
  const response = await fetch(`${BASE}/api/projects/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Failed to delete project");
}

export async function addProjectMember(projectId: string, userId: string): Promise<void> {
  const response = await fetch(`${BASE}/api/projects/${projectId}/members`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  if (!response.ok) throw new Error("Failed to add project member");
}

export async function removeProjectMember(projectId: string, userId: string): Promise<void> {
  const response = await fetch(`${BASE}/api/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to remove project member");
}

// ========== Users API ==========

export async function getUsers(search?: string): Promise<UserWithProjects[]> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString();
  const url = `${BASE}/api/users${query ? `?${query}` : ""}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch users");
  return response.json();
}

export async function getUserStats(): Promise<UserStats> {
  const response = await fetch(`${BASE}/api/users/stats`);
  if (!response.ok) throw new Error("Failed to fetch user stats");
  return response.json();
}

export async function getUser(id: string): Promise<UserWithProjects> {
  const response = await fetch(`${BASE}/api/users/${id}`);
  if (!response.ok) throw new Error("Failed to fetch user");
  return response.json();
}

export async function createUser(data: UserCreate): Promise<User> {
  const response = await fetch(`${BASE}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create user");
  return response.json();
}

export async function updateUser(id: string, data: UserUpdate): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update user");
  return response.json();
}

export async function deleteUser(id: string): Promise<void> {
  const response = await fetch(`${BASE}/api/users/${id}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Failed to delete user");
}

export async function resendInvite(id: string): Promise<void> {
  const response = await fetch(`${BASE}/api/users/${id}/resend-invite`, { method: "POST" });
  if (!response.ok) throw new Error("Failed to resend invite");
}

export async function revokeInvite(id: string): Promise<void> {
  const response = await fetch(`${BASE}/api/users/${id}/revoke-invite`, { method: "POST" });
  if (!response.ok) throw new Error("Failed to revoke invite");
}
