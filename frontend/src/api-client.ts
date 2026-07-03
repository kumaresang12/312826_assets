import type {
  UserResponse,
  WorklistResponse,
  WorklistSummaryResponse,
  FilterOptionsResponse,
  RecentProjectsResponse,
  TaskResponse,
  WorklistParams,
  UpdateTaskStatusInput
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_summary(): Promise<WorklistSummaryResponse> {
  const res = await fetch(`${API_BASE}/worklist/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${API_BASE}/filter-options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_projects(limit: number = 5): Promise<RecentProjectsResponse> {
  const res = await fetch(`${API_BASE}/projects/recent?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: UpdateTaskStatusInput): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}