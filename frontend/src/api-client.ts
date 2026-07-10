import type { WorklistResponse, WorklistListParams, UserProfileResponse, ProjectSummaryResponse, ChatSummaryResponse, ChatCreateRequest, ChatResponse, TaskDetailResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${API_BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_projects(limit?: number): Promise<ProjectSummaryResponse[]> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/api/v1/projects/recent?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_chats(limit?: number): Promise<ChatSummaryResponse[]> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/api/v1/chats/recent?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<TaskDetailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data?: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data || {}),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_project_access(project_id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/access`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}