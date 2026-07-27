/**
 * API client for AIRE Worklist.
 */

import type {
  WorklistResponse,
  FlatWorklistResponse,
  ClientsFilterResponse,
  ProjectsFilterResponse,
  TaskStatusUpdateRequest,
  TaskStatusUpdateResponse,
  TaskStatus,
} from "./types";

// Base path for API calls - matches the backend BASE_PATH
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Get hierarchical worklist (Client → Project → Step → Task).
 */
export async function getWorklist(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  clientIds?: string[];
}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  
  if (params?.page) {
    searchParams.set("page", String(params.page));
  }
  if (params?.pageSize) {
    searchParams.set("pageSize", String(params.pageSize));
  }
  if (params?.search) {
    searchParams.set("search", params.search);
  }
  if (params?.clientIds?.length) {
    searchParams.set("clientIds", params.clientIds.join(","));
  }
  
  const queryString = searchParams.toString();
  const url = `${BASE}/api/v1/worklist${queryString ? `?${queryString}` : ""}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get flat worklist for table view.
 */
export async function getFlatWorklist(params?: {
  page?: number;
  pageSize?: number;
  search?: string;
  clientIds?: string[];
  projectIds?: string[];
  statuses?: TaskStatus[];
}): Promise<FlatWorklistResponse> {
  const searchParams = new URLSearchParams();
  
  if (params?.page) {
    searchParams.set("page", String(params.page));
  }
  if (params?.pageSize) {
    searchParams.set("pageSize", String(params.pageSize));
  }
  if (params?.search) {
    searchParams.set("search", params.search);
  }
  if (params?.clientIds?.length) {
    searchParams.set("clientIds", params.clientIds.join(","));
  }
  if (params?.projectIds?.length) {
    searchParams.set("projectIds", params.projectIds.join(","));
  }
  if (params?.statuses?.length) {
    searchParams.set("statuses", params.statuses.join(","));
  }
  
  const queryString = searchParams.toString();
  const url = `${BASE}/api/v1/worklist/flat${queryString ? `?${queryString}` : ""}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch flat worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get clients list for filter dropdown.
 */
export async function getClients(): Promise<ClientsFilterResponse> {
  const response = await fetch(`${BASE}/api/v1/worklist/clients`);
  if (!response.ok) {
    throw new Error(`Failed to fetch clients: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get projects list for filter dropdown.
 */
export async function getProjects(clientIds?: string[]): Promise<ProjectsFilterResponse> {
  const searchParams = new URLSearchParams();
  
  if (clientIds?.length) {
    searchParams.set("clientIds", clientIds.join(","));
  }
  
  const queryString = searchParams.toString();
  const url = `${BASE}/api/v1/worklist/projects${queryString ? `?${queryString}` : ""}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Update task status.
 */
export async function updateTaskStatus(
  taskId: string,
  request: TaskStatusUpdateRequest
): Promise<TaskStatusUpdateResponse> {
  const response = await fetch(`${BASE}/api/v1/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to update task: ${response.statusText}`);
  }
  return response.json();
}
