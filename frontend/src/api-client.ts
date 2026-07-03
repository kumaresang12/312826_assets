import type {
  WorklistResponse,
  WorklistListParams,
  WorklistSummary,
  ClientsResponse,
  TaskDetail,
  TaskStatusUpdate,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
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

export async function get_worklist_summary(): Promise<WorklistSummary> {
  const res = await fetch(`${API_BASE}/worklist/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(search?: string): Promise<ClientsResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const res = await fetch(`${API_BASE}/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: TaskStatusUpdate): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}