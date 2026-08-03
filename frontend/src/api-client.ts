/**
 * API client for AIRE Worklist
 */

import type {
  Chat,
  Client,
  FiltersResponse,
  Project,
  Task,
  TaskUpdate,
  TaskWithDetails,
  User,
  WorklistParams,
  WorklistResponse,
} from './types';

// Base URL for API requests - uses the Vite base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Generic fetch wrapper with error handling
 */
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

/**
 * Get paginated worklist with optional filters
 */
export async function getWorklist(params?: WorklistParams): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  
  if (params?.page) {
    searchParams.set('page', params.page.toString());
  }
  if (params?.limit) {
    searchParams.set('limit', params.limit.toString());
  }
  if (params?.search) {
    searchParams.set('search', params.search);
  }
  if (params?.client_ids && params.client_ids.length > 0) {
    searchParams.set('client_ids', params.client_ids.join(','));
  }
  if (params?.project_ids && params.project_ids.length > 0) {
    searchParams.set('project_ids', params.project_ids.join(','));
  }
  if (params?.statuses && params.statuses.length > 0) {
    searchParams.set('statuses', params.statuses.join(','));
  }

  const query = searchParams.toString();
  const endpoint = `/api/v1/worklist${query ? `?${query}` : ''}`;
  
  return apiFetch<WorklistResponse>(endpoint);
}

/**
 * Get available filter options
 */
export async function getWorklistFilters(): Promise<FiltersResponse> {
  return apiFetch<FiltersResponse>('/api/v1/worklist/filters');
}

/**
 * Get task details by ID
 */
export async function getTask(taskId: string): Promise<TaskWithDetails> {
  return apiFetch<TaskWithDetails>(`/api/v1/tasks/${taskId}`);
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  data: TaskUpdate
): Promise<Task> {
  return apiFetch<Task>(`/api/v1/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

/**
 * Get all clients
 */
export async function getClients(): Promise<Client[]> {
  return apiFetch<Client[]>('/api/v1/clients');
}

/**
 * Get projects, optionally filtered by client
 */
export async function getProjects(clientId?: string): Promise<Project[]> {
  const query = clientId ? `?client_id=${clientId}` : '';
  return apiFetch<Project[]>(`/api/v1/projects${query}`);
}

/**
 * Get current user profile
 */
export async function getUserProfile(): Promise<User> {
  return apiFetch<User>('/api/v1/user/profile');
}

/**
 * Get recent chats
 */
export async function getRecentChats(limit = 5): Promise<Chat[]> {
  return apiFetch<Chat[]>(`/api/v1/chats/recent?limit=${limit}`);
}
