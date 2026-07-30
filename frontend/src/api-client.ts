/**
 * API client for Planify
 */

import type {
  CreateProjectRequest,
  CreateUserRequest,
  AssignProjectsRequest,
  Project,
  ProjectListResponse,
  ProjectsSummary,
  TaskSummary,
  UpdateProjectRequest,
  UpdateUserRequest,
  User,
  UserListResponse,
  UsersSummary,
  MessageResponse,
} from "./types";

// Base URL for API calls - matches the backend BASE_PATH configuration
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ========================
// Projects API
// ========================

export async function getProjects(search?: string): Promise<ProjectListResponse> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${BASE}/api/projects${query}`);
  if (!response.ok) throw new Error("Failed to fetch projects");
  return response.json();
}

export async function getProject(projectId: string): Promise<Project> {
  const response = await fetch(`${BASE}/api/projects/${projectId}`);
  if (!response.ok) throw new Error("Failed to fetch project");
  return response.json();
}

export async function createProject(data: CreateProjectRequest): Promise<Project> {
  const response = await fetch(`${BASE}/api/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create project");
  return response.json();
}

export async function updateProject(
  projectId: string,
  data: UpdateProjectRequest
): Promise<Project> {
  const response = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update project");
  return response.json();
}

export async function deleteProject(projectId: string): Promise<void> {
  const response = await fetch(`${BASE}/api/projects/${projectId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete project");
}

export async function getProjectTaskSummary(projectId: string): Promise<TaskSummary> {
  const response = await fetch(`${BASE}/api/projects/${projectId}/tasks/summary`);
  if (!response.ok) throw new Error("Failed to fetch task summary");
  return response.json();
}

// ========================
// Users API
// ========================

export async function getUsers(
  search?: string,
  status?: string
): Promise<UserListResponse> {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${BASE}/api/users${query}`);
  if (!response.ok) throw new Error("Failed to fetch users");
  return response.json();
}

export async function getUser(userId: string): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`);
  if (!response.ok) throw new Error("Failed to fetch user");
  return response.json();
}

export async function createUser(data: CreateUserRequest): Promise<User> {
  const response = await fetch(`${BASE}/api/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to create user");
  return response.json();
}

export async function updateUser(
  userId: string,
  data: UpdateUserRequest
): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update user");
  return response.json();
}

export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: "DELETE",
  });
  if (!response.ok) throw new Error("Failed to delete user");
}

export async function resendInvite(userId: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/users/${userId}/resend-invite`, {
    method: "POST",
  });
  if (!response.ok) throw new Error("Failed to resend invite");
  return response.json();
}

export async function updateUserAssignments(
  userId: string,
  data: AssignProjectsRequest
): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}/assignments`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error("Failed to update assignments");
  return response.json();
}

// ========================
// Dashboard API
// ========================

export async function getProjectsSummary(): Promise<ProjectsSummary> {
  const response = await fetch(`${BASE}/api/dashboard/projects-summary`);
  if (!response.ok) throw new Error("Failed to fetch projects summary");
  return response.json();
}

export async function getUsersSummary(): Promise<UsersSummary> {
  const response = await fetch(`${BASE}/api/dashboard/users-summary`);
  if (!response.ok) throw new Error("Failed to fetch users summary");
  return response.json();
}
