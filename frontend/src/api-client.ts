import type { WorklistResponse, WorklistSummary, FilterOptionsResponse, UserResponse, TaskResponse, WorklistParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_summary(): Promise<WorklistSummary> {
  const res = await fetch(`${BASE}/api/v1/worklist/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${BASE}/api/v1/filters/options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_task_completed(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}