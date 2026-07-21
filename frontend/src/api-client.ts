/**
 * API client for the Dashboard application
 */

import type {
  DashboardData,
  Owner,
  Project,
  Task,
  TaskCreate,
  TaskFilters,
  TaskUpdate,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Health check
export async function healthCheck(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/health`);
  if (!res.ok) throw new Error("Health check failed");
  return res.json();
}

// Task operations
export async function getTasks(filters?: TaskFilters): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.project) params.set("project", filters.project);
  if (filters?.priority) params.set("priority", filters.priority);

  const queryString = params.toString();
  const url = queryString
    ? `${BASE}/api/tasks?${queryString}`
    : `${BASE}/api/tasks`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch tasks");
  return res.json();
}

export async function getTask(taskId: string): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`);
  if (!res.ok) throw new Error("Failed to fetch task");
  return res.json();
}

export async function createTask(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create task");
  return res.json();
}

export async function updateTask(
  taskId: string,
  data: TaskUpdate
): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update task");
  return res.json();
}

export async function deleteTask(taskId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete task");
}

// Project operations
export async function getProjects(): Promise<Project[]> {
  const res = await fetch(`${BASE}/api/projects`);
  if (!res.ok) throw new Error("Failed to fetch projects");
  return res.json();
}

// Owner operations
export async function getOwners(): Promise<Owner[]> {
  const res = await fetch(`${BASE}/api/owners`);
  if (!res.ok) throw new Error("Failed to fetch owners");
  return res.json();
}

export async function getOwner(ownerId: string): Promise<Owner> {
  const res = await fetch(`${BASE}/api/owners/${ownerId}`);
  if (!res.ok) throw new Error("Failed to fetch owner");
  return res.json();
}

// Dashboard operations
export async function getDashboard(): Promise<DashboardData> {
  const res = await fetch(`${BASE}/api/dashboard`);
  if (!res.ok) throw new Error("Failed to fetch dashboard");
  return res.json();
}
