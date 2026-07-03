import type { WorklistResponse, WorklistParams, TaskResponse, HealthResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${API_BASE}/worklist?${queryString}` : `${API_BASE}/worklist`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_task_completed(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/complete`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}