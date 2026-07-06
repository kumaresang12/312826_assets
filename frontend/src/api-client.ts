import type { HealthResponse, WorklistResponse, FiltersResponse, UserProfile, WorklistParams } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthResponse> {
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
export async function get_filters(): Promise<FiltersResponse> {
  const res = await fetch(`${BASE}/api/v1/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user_profile(): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}