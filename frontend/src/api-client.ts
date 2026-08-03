/**
 * API client for AIRE Worklist.
 */

import type {
  FilterOptions,
  Task,
  TaskStatusUpdate,
  UserProfileResponse,
  WorklistFilters,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Get paginated worklist with optional filters.
 */
export async function getWorklist(filters?: WorklistFilters): Promise<WorklistResponse> {
  const params = new URLSearchParams();
  
  if (filters?.page) {
    params.set("page", String(filters.page));
  }
  if (filters?.pageSize) {
    params.set("pageSize", String(filters.pageSize));
  }
  if (filters?.search) {
    params.set("search", filters.search);
  }
  if (filters?.clientIds && filters.clientIds.length > 0) {
    params.set("clientIds", filters.clientIds.join(","));
  }
  if (filters?.sortBy) {
    params.set("sortBy", filters.sortBy);
  }
  if (filters?.sortOrder) {
    params.set("sortOrder", filters.sortOrder);
  }
  
  const queryString = params.toString();
  const url = `${BASE}/api/v1/worklist${queryString ? `?${queryString}` : ""}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get available filter options.
 */
export async function getFilterOptions(): Promise<FilterOptions> {
  const response = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!response.ok) {
    throw new Error(`Failed to fetch filter options: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Update task status.
 */
export async function updateTaskStatus(
  taskId: string,
  data: TaskStatusUpdate
): Promise<Task> {
  const response = await fetch(`${BASE}/api/v1/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`Failed to update task status: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get user profile with recent chats.
 */
export async function getUserProfile(): Promise<UserProfileResponse> {
  const response = await fetch(`${BASE}/api/v1/user/profile`);
  if (!response.ok) {
    throw new Error(`Failed to fetch user profile: ${response.statusText}`);
  }
  return response.json();
}
