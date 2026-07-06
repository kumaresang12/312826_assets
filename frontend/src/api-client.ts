import type {
  UserResponse,
  WorklistResponse,
  WorklistFilterOptionsResponse,
  TaskResponse,
  TaskStatusUpdateRequest,
  WorklistListParams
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

export async function get_worklist(params: WorklistListParams = {}): Promise<WorklistResponse> {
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

export async function get_worklist_filters(): Promise<WorklistFilterOptionsResponse> {
  const res = await fetch(`${API_BASE}/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_task_complete(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/complete`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}