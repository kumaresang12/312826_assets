import type {
  WorklistTask,
  WorklistTaskListResponse,
  WorklistTaskStatusUpdate,
  WorklistGroupedResponse,
  WorklistFilterOptions,
  WorklistTaskListParams,
  WorklistGroupedParams,
  Chat
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks(params: WorklistTaskListParams = {}): Promise<WorklistTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks_grouped(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_task_status(task_id: string, data: WorklistTaskStatusUpdate): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_filter_options(): Promise<WorklistFilterOptions> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_chats(limit: number = 5): Promise<{ chats: Chat[] }> {
  const res = await fetch(`${API_BASE}/api/v1/chats/recent?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}