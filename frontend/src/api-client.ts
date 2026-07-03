import type { TaskResponse, WorklistFlatResponse, WorklistFilterOptions, WorklistListParams, WorklistGroupedResponse, WorklistGroupedParams, HealthResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_flat(params: WorklistListParams = {}): Promise<WorklistFlatResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_grouped(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_filter_options(): Promise<WorklistFilterOptions> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}