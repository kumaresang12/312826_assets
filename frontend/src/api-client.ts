/**
 * API client for AIRE Worklist
 */

import type {
  ActionRequest,
  ActionResponse,
  FiltersResponse,
  HealthResponse,
  UserProfile,
  WorklistQueryParams,
  WorklistResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Health check
 */
export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(`${BASE}/api/health`);
  if (!response.ok) {
    throw new Error(`Health check failed: ${response.status}`);
  }
  return response.json();
}

/**
 * Get paginated worklist with optional filters
 */
export async function getWorklist(params?: WorklistQueryParams): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();

  if (params?.page) {
    searchParams.set('page', String(params.page));
  }
  if (params?.pageSize) {
    searchParams.set('pageSize', String(params.pageSize));
  }
  if (params?.search) {
    searchParams.set('search', params.search);
  }
  if (params?.clientIds && params.clientIds.length > 0) {
    searchParams.set('clientIds', params.clientIds.join(','));
  }
  if (params?.statuses && params.statuses.length > 0) {
    searchParams.set('statuses', params.statuses.join(','));
  }
  if (params?.sortBy) {
    searchParams.set('sortBy', params.sortBy);
  }
  if (params?.sortOrder) {
    searchParams.set('sortOrder', params.sortOrder);
  }

  const queryString = searchParams.toString();
  const url = `${BASE}/api/worklist${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.status}`);
  }
  return response.json();
}

/**
 * Execute an action on a task
 */
export async function executeTaskAction(
  taskId: string,
  request: ActionRequest
): Promise<ActionResponse> {
  const response = await fetch(`${BASE}/api/worklist/${taskId}/actions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to execute action: ${response.status}`);
  }
  return response.json();
}

/**
 * Get filter options
 */
export async function getFilters(): Promise<FiltersResponse> {
  const response = await fetch(`${BASE}/api/worklist/filters`);
  if (!response.ok) {
    throw new Error(`Failed to fetch filters: ${response.status}`);
  }
  return response.json();
}

/**
 * Get current user profile
 */
export async function getCurrentUser(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/users/me`);
  if (!response.ok) {
    throw new Error(`Failed to fetch user profile: ${response.status}`);
  }
  return response.json();
}
