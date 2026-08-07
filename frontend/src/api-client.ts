/**
 * API client for AIRE Worklist
 */

import type {
  WorklistResponse,
  FilterResponse,
  TaskStatusUpdateRequest,
  TaskStatusUpdateResponse,
  UserProfile,
  RecentChatsResponse,
  HealthResponse,
  WorklistFilters,
} from './types';

// Base URL for API calls - uses the Vite base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Fetch the worklist with optional filters
 */
export async function getWorklist(filters?: Partial<WorklistFilters>): Promise<WorklistResponse> {
  const params = new URLSearchParams();
  
  if (filters?.page) {
    params.set('page', filters.page.toString());
  }
  if (filters?.pageSize) {
    params.set('pageSize', filters.pageSize.toString());
  }
  if (filters?.search) {
    params.set('search', filters.search);
  }
  if (filters?.clientIds && filters.clientIds.length > 0) {
    params.set('clientIds', filters.clientIds.join(','));
  }
  
  const queryString = params.toString();
  const url = `${BASE}/api/worklist${queryString ? `?${queryString}` : ''}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Fetch filter options
 */
export async function getWorklistFilters(): Promise<FilterResponse> {
  const response = await fetch(`${BASE}/api/worklist/filters`);
  if (!response.ok) {
    throw new Error(`Failed to fetch filters: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  data: TaskStatusUpdateRequest
): Promise<TaskStatusUpdateResponse> {
  const response = await fetch(`${BASE}/api/tasks/${taskId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error(`Failed to update task status: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Fetch user profile
 */
export async function getUserProfile(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/user/profile`);
  if (!response.ok) {
    throw new Error(`Failed to fetch user profile: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Fetch recent chats
 */
export async function getRecentChats(): Promise<RecentChatsResponse> {
  const response = await fetch(`${BASE}/api/chats/recent`);
  if (!response.ok) {
    throw new Error(`Failed to fetch recent chats: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Health check
 */
export async function healthCheck(): Promise<HealthResponse> {
  const response = await fetch(`${BASE}/api/health`);
  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`);
  }
  return response.json();
}
