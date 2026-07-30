/**
 * API client for AIRE Worklist.
 */

import type {
  WorklistResponse,
  WorkItemDetailResponse,
  StatusUpdateRequest,
  StatusUpdateResponse,
  UserResponse,
  WorklistFilters,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Get paginated worklist items.
 */
export async function getWorklist(
  filters?: WorklistFilters
): Promise<WorklistResponse> {
  const params = new URLSearchParams();

  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.search) params.set("search", filters.search);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.sortBy) params.set("sortBy", filters.sortBy);
  if (filters?.sortOrder) params.set("sortOrder", filters.sortOrder);

  const queryString = params.toString();
  const url = `${BASE}/api/v1/worklist${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get work item details by ID.
 */
export async function getWorkItem(id: string): Promise<WorkItemDetailResponse> {
  const response = await fetch(`${BASE}/api/v1/worklist/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch work item: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Update work item status.
 */
export async function updateWorkItemStatus(
  id: string,
  data: StatusUpdateRequest
): Promise<StatusUpdateResponse> {
  const response = await fetch(`${BASE}/api/v1/worklist/${id}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`Failed to update status: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get current user information.
 */
export async function getCurrentUser(): Promise<UserResponse> {
  const response = await fetch(`${BASE}/api/v1/user/me`);
  if (!response.ok) {
    throw new Error(`Failed to fetch user: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Health check.
 */
export async function healthCheck(): Promise<{ status: string }> {
  const response = await fetch(`${BASE}/api/health`);
  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`);
  }
  return response.json();
}
