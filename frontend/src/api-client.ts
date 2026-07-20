/**
 * API client for the Worklist application.
 */

import type {
  Client,
  ClientWithStats,
  Project,
  ProjectWithStats,
  Task,
  TaskCreate,
  TasksResponse,
  TaskStatus,
  TaskUpdate,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Helper function for API requests
async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Client endpoints
export async function getClients(): Promise<Client[]> {
  return fetchApi<Client[]>("/api/clients");
}

export async function getClientsWithStats(): Promise<ClientWithStats[]> {
  return fetchApi<ClientWithStats[]>("/api/clients/stats");
}

// Project endpoints
export async function getProjects(clientId?: string): Promise<Project[]> {
  const params = clientId ? `?client_id=${clientId}` : "";
  return fetchApi<Project[]>(`/api/projects${params}`);
}

export async function getClientProjectsWithStats(
  clientId: string
): Promise<ProjectWithStats[]> {
  return fetchApi<ProjectWithStats[]>(`/api/clients/${clientId}/projects/stats`);
}

// Task endpoints
export async function getTasks(params?: {
  client_id?: string;
  project_id?: string;
  status?: TaskStatus;
  search?: string;
  page?: number;
  per_page?: number;
}): Promise<TasksResponse> {
  const searchParams = new URLSearchParams();
  if (params?.client_id) searchParams.set("client_id", params.client_id);
  if (params?.project_id) searchParams.set("project_id", params.project_id);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.per_page) searchParams.set("per_page", params.per_page.toString());

  const queryString = searchParams.toString();
  return fetchApi<TasksResponse>(`/api/tasks${queryString ? `?${queryString}` : ""}`);
}

export async function getProjectTasks(projectId: string): Promise<Task[]> {
  return fetchApi<Task[]>(`/api/projects/${projectId}/tasks`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return fetchApi<Task>("/api/tasks", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return fetchApi<Task>(`/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<void> {
  return fetchApi<void>(`/api/tasks/${id}`, {
    method: "DELETE",
  });
}
