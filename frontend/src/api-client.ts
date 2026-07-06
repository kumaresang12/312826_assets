import type { HealthStatus, WorklistResponse, WorklistFilters, User, WorklistListParams } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthStatus> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_filters(): Promise<WorklistFilters> {
  const res = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_current_user(): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}