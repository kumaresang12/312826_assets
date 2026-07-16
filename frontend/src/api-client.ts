import type {
  WorklistResponse,
  WorklistFiltersResponse,
  TaskDetailResponse,
  TaskResponse,
  TaskStatus,
  UserProfileResponse,
  RecentChatsResponse,
  ProjectListResponse
} from './types';

export const BASE = (import.meta as unknown as { env: { BASE_URL: string } }).env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export async function healthCheck(): Promise<{ status: string }> {
  return fetchJson(`${API}/health`);
}

export interface GetWorklistParams {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  task_type?: string[];
  sort_by?: string;
  order?: string;
}

export async function getWorklist(params: GetWorklistParams = {}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.append('page', String(params.page));
  if (params.page_size) searchParams.append('page_size', String(params.page_size));
  if (params.search) searchParams.append('search', params.search);
  if (params.client_id) params.client_id.forEach(v => searchParams.append('client_id', v));
  if (params.project_id) params.project_id.forEach(v => searchParams.append('project_id', v));
  if (params.status) params.status.forEach(v => searchParams.append('status', v));
  if (params.task_type) params.task_type.forEach(v => searchParams.append('task_type', v));
  if (params.sort_by) searchParams.append('sort_by', params.sort_by);
  if (params.order) searchParams.append('order', params.order);
  const query = searchParams.toString();
  return fetchJson(`${API}/worklist${query ? `?${query}` : ''}`);
}

export async function getWorklistFilters(): Promise<WorklistFiltersResponse> {
  return fetchJson(`${API}/worklist/filters`);
}

export async function exportWorklist(params: {
  search?: string;
  client_id?: string[];
  status?: string[];
  format?: string;
} = {}): Promise<string> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.append('search', params.search);
  if (params.client_id) params.client_id.forEach(v => searchParams.append('client_id', v));
  if (params.status) params.status.forEach(v => searchParams.append('status', v));
  searchParams.append('format', params.format || 'csv');
  const query = searchParams.toString();
  const res = await fetch(`${API}/worklist/export?${query}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

export async function getTask(taskId: string): Promise<TaskDetailResponse> {
  return fetchJson(`${API}/tasks/${taskId}`);
}

export async function updateTaskStatus(taskId: string, status: TaskStatus): Promise<TaskResponse> {
  return fetchJson(`${API}/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getUserProfile(): Promise<UserProfileResponse> {
  return fetchJson(`${API}/user/profile`);
}

export async function updateUserProfile(data: { name?: string; avatar_url?: string | null }): Promise<UserProfileResponse> {
  return fetchJson(`${API}/user/profile`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getRecentChats(limit: number = 5): Promise<RecentChatsResponse> {
  return fetchJson(`${API}/chats/recent?limit=${limit}`);
}

export async function getProjects(params: {
  page?: number;
  page_size?: number;
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
} = {}): Promise<ProjectListResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.append('page', String(params.page));
  if (params.page_size) searchParams.append('page_size', String(params.page_size));
  if (params.search) searchParams.append('search', params.search);
  if (params.client_id) searchParams.append('client_id', params.client_id);
  if (params.status) searchParams.append('status', params.status);
  if (params.sort_by) searchParams.append('sort_by', params.sort_by);
  if (params.order) searchParams.append('order', params.order);
  const query = searchParams.toString();
  return fetchJson(`${API}/projects${query ? `?${query}` : ''}`);
}