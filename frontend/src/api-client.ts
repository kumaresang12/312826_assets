import type {
  TasksResponse,
  GroupedTasksResponse,
  FilterOptions,
  MarkCompletedRequest,
  MarkCompletedResponse,
  HealthResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = '/api';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

export async function getHealth(): Promise<HealthResponse> {
  return fetchJson<HealthResponse>(`${API_BASE}/health`);
}

export async function getTasks(params: {
  page?: number;
  per_page?: number;
  search?: string;
  client_ids?: string[];
  project_ids?: string[];
  task_names?: string[];
}): Promise<TasksResponse> {
  const searchParams = new URLSearchParams();
  
  if (params.page) searchParams.set('page', String(params.page));
  if (params.per_page) searchParams.set('per_page', String(params.per_page));
  if (params.search) searchParams.set('search', params.search);
  if (params.client_ids?.length) searchParams.set('client_ids', params.client_ids.join(','));
  if (params.project_ids?.length) searchParams.set('project_ids', params.project_ids.join(','));
  if (params.task_names?.length) searchParams.set('task_names', params.task_names.join(','));
  
  const query = searchParams.toString();
  return fetchJson<TasksResponse>(`${API_BASE}/tasks${query ? `?${query}` : ''}`);
}

export async function getGroupedTasks(params: {
  search?: string;
  client_ids?: string[];
  project_ids?: string[];
  task_names?: string[];
}): Promise<GroupedTasksResponse> {
  const searchParams = new URLSearchParams();
  
  if (params.search) searchParams.set('search', params.search);
  if (params.client_ids?.length) searchParams.set('client_ids', params.client_ids.join(','));
  if (params.project_ids?.length) searchParams.set('project_ids', params.project_ids.join(','));
  if (params.task_names?.length) searchParams.set('task_names', params.task_names.join(','));
  
  const query = searchParams.toString();
  return fetchJson<GroupedTasksResponse>(`${API_BASE}/tasks/grouped${query ? `?${query}` : ''}`);
}

export async function markTaskCompleted(request: MarkCompletedRequest): Promise<MarkCompletedResponse> {
  return fetchJson<MarkCompletedResponse>(`${API_BASE}/tasks/complete`, {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

export async function getFilterOptions(): Promise<FilterOptions> {
  return fetchJson<FilterOptions>(`${API_BASE}/filters`);
}
