/**
 * API client for AIRE Worklist backend.
 */
import type {
  ClientFilterOption,
  FilterOptionsResponse,
  FilterState,
  FlatWorklistResponse,
  TaskResponse,
  TaskUpdate,
  UserProfile,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Build query string from filter state.
 */
function buildQueryParams(
  filters?: Partial<FilterState>,
  page?: number,
  pageSize?: number
): string {
  const params = new URLSearchParams();
  if (page) params.set("page", String(page));
  if (pageSize) params.set("pageSize", String(pageSize));
  if (filters?.search) params.set("search", filters.search);
  if (filters?.clientIds?.length)
    params.set("clientIds", filters.clientIds.join(","));
  if (filters?.projectIds?.length)
    params.set("projectIds", filters.projectIds.join(","));
  if (filters?.statuses?.length)
    params.set("statuses", filters.statuses.join(","));
  return params.toString();
}

/**
 * Get user profile.
 */
export async function getUserProfile(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/user/profile`);
  if (!response.ok) {
    throw new Error("Failed to fetch user profile");
  }
  return response.json();
}

/**
 * Get clients for filter dropdown.
 */
export async function getClients(): Promise<ClientFilterOption[]> {
  const response = await fetch(`${BASE}/api/clients`);
  if (!response.ok) {
    throw new Error("Failed to fetch clients");
  }
  return response.json();
}

/**
 * Get filter options.
 */
export async function getFilterOptions(): Promise<FilterOptionsResponse> {
  const response = await fetch(`${BASE}/api/filters`);
  if (!response.ok) {
    throw new Error("Failed to fetch filter options");
  }
  return response.json();
}

/**
 * Get hierarchical worklist (grouped by client/project).
 */
export async function getWorklist(
  filters?: Partial<FilterState>,
  page: number = 1,
  pageSize: number = 10
): Promise<WorklistResponse> {
  const queryString = buildQueryParams(filters, page, pageSize);
  const url = `${BASE}/api/worklist${queryString ? `?${queryString}` : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch worklist");
  }
  return response.json();
}

/**
 * Get flat worklist (table view).
 */
export async function getFlatWorklist(
  filters?: Partial<FilterState>,
  page: number = 1,
  pageSize: number = 10
): Promise<FlatWorklistResponse> {
  const queryString = buildQueryParams(filters, page, pageSize);
  const url = `${BASE}/api/worklist/flat${queryString ? `?${queryString}` : ""}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch flat worklist");
  }
  return response.json();
}

/**
 * Update task status.
 */
export async function updateTaskStatus(
  taskId: string,
  update: TaskUpdate
): Promise<TaskResponse> {
  const response = await fetch(`${BASE}/api/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(update),
  });
  if (!response.ok) {
    throw new Error("Failed to update task status");
  }
  return response.json();
}

/**
 * Get a single task.
 */
export async function getTask(taskId: string): Promise<TaskResponse> {
  const response = await fetch(`${BASE}/api/tasks/${taskId}`);
  if (!response.ok) {
    throw new Error("Failed to fetch task");
  }
  return response.json();
}
