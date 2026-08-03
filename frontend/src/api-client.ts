/**
 * API client for AIRE Worklist
 */

import type {
  FilterOptions,
  StatusUpdateRequest,
  StatusUpdateResponse,
  WorklistParams,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Get paginated worklist items
 */
export async function getWorklist(
  params?: WorklistParams
): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.search) searchParams.set("search", params.search);
  if (params?.status) {
    params.status.forEach((s) => searchParams.append("status", s));
  }
  if (params?.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params?.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const queryString = searchParams.toString();
  const url = `${BASE}/api/v1/worklist${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  data: StatusUpdateRequest
): Promise<StatusUpdateResponse> {
  const response = await fetch(`${BASE}/api/v1/worklist/${taskId}/status`, {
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
 * Get filter options
 */
export async function getFilterOptions(): Promise<FilterOptions> {
  const response = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!response.ok) {
    throw new Error(`Failed to fetch filter options: ${response.statusText}`);
  }
  return response.json();
}
