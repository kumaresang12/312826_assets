import type {
  WorklistResponse,
  WorklistParams,
  ClientListResponse,
  UserResponse,
  ChatListResponse,
  TaskStatusUpdateRequest,
  TaskResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;

export async function get_health(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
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
  const res = await fetch(`${API_BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(params: { page?: number; page_size?: number; search?: string } = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chats(params: { page?: number; page_size?: number; project_id?: string; archived?: boolean } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}