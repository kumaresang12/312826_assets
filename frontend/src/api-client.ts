/**
 * API client for the worklist application.
 */

import type {
  Client,
  FilterOptions,
  GroupedClient,
  GroupedTaskFilters,
  PaginatedTasks,
  Project,
  Task,
  TaskCreate,
  TaskFilters,
  TaskUpdate,
  TaskWithDetails,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Clients
export async function getClients(): Promise<Client[]> {
  return fetchApi<Client[]>('/api/clients');
}

export async function getClient(id: string): Promise<Client> {
  return fetchApi<Client>(`/api/clients/${id}`);
}

// Projects
export async function getProjects(clientId?: string): Promise<Project[]> {
  const params = clientId ? `?client_id=${clientId}` : '';
  return fetchApi<Project[]>(`/api/projects${params}`);
}

export async function getProject(id: string): Promise<Project> {
  return fetchApi<Project>(`/api/projects/${id}`);
}

// Tasks
export async function getTasks(filters?: TaskFilters): Promise<PaginatedTasks> {
  const params = new URLSearchParams();
  if (filters?.client_id) params.append('client_id', filters.client_id);
  if (filters?.project_id) params.append('project_id', filters.project_id);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.per_page) params.append('per_page', String(filters.per_page));

  const query = params.toString();
  return fetchApi<PaginatedTasks>(`/api/tasks${query ? `?${query}` : ''}`);
}

export async function getGroupedTasks(filters?: GroupedTaskFilters): Promise<GroupedClient[]> {
  const params = new URLSearchParams();
  if (filters?.client_ids?.length) params.append('client_ids', filters.client_ids.join(','));
  if (filters?.project_ids?.length) params.append('project_ids', filters.project_ids.join(','));
  if (filters?.statuses?.length) params.append('statuses', filters.statuses.join(','));
  if (filters?.search) params.append('search', filters.search);

  const query = params.toString();
  return fetchApi<GroupedClient[]>(`/api/tasks/grouped${query ? `?${query}` : ''}`);
}

export async function getTask(id: string): Promise<TaskWithDetails> {
  return fetchApi<TaskWithDetails>(`/api/tasks/${id}`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return fetchApi<Task>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return fetchApi<Task>(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<void> {
  return fetchApi<void>(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
}

// Filters
export async function getFilterOptions(): Promise<FilterOptions> {
  return fetchApi<FilterOptions>('/api/filters');
}
