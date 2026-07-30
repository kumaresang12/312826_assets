/**
 * API client for AIRE Worklist
 */

import type {
  Chat,
  ChatCreate,
  ChatListResponse,
  ProjectListResponse,
  TaskStatusUpdate,
  UserProfile,
  WorklistFilters,
  WorklistResponse,
  WorklistTask,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Get paginated worklist tasks
 */
export async function getWorklist(filters?: WorklistFilters): Promise<WorklistResponse> {
  const params = new URLSearchParams();
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  if (filters?.search) params.set("search", filters.search);

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${BASE}/api/v1/worklist${query}`);
  if (!response.ok) {
    throw new Error("Failed to fetch worklist");
  }
  return response.json();
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  data: TaskStatusUpdate
): Promise<WorklistTask> {
  const response = await fetch(`${BASE}/api/v1/worklist/${taskId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to update task status");
  }
  return response.json();
}

/**
 * Get current user profile
 */
export async function getCurrentUser(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/v1/users/me`);
  if (!response.ok) {
    throw new Error("Failed to fetch user profile");
  }
  return response.json();
}

/**
 * Get recent chats
 */
export async function getRecentChats(limit?: number): Promise<ChatListResponse> {
  const params = limit ? `?limit=${limit}` : "";
  const response = await fetch(`${BASE}/api/v1/chats/recent${params}`);
  if (!response.ok) {
    throw new Error("Failed to fetch recent chats");
  }
  return response.json();
}

/**
 * Create a new chat
 */
export async function createChat(data: ChatCreate): Promise<Chat> {
  const response = await fetch(`${BASE}/api/v1/chats`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to create chat");
  }
  return response.json();
}

/**
 * Get projects list
 */
export async function getProjects(favorites?: boolean): Promise<ProjectListResponse> {
  const params = favorites !== undefined ? `?favorites=${favorites}` : "";
  const response = await fetch(`${BASE}/api/v1/projects${params}`);
  if (!response.ok) {
    throw new Error("Failed to fetch projects");
  }
  return response.json();
}
