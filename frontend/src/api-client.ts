import type {
  WorklistResponse,
  WorklistParams,
  UserProfileResponse,
  ChatsListResponse,
  ChatsParams,
  ChatCreateRequest,
  ChatResponse,
  FilterOptionsResponse,
  TaskStatusUpdateRequest,
  TaskResponse,
  UserPreferencesResponse,
  UserPreferencesUpdateRequest,
  WorklistFlatResponse,
  WorklistFlatParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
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
  const url = queryString ? `${API_BASE}/api/v1/worklist?${queryString}` : `${API_BASE}/api/v1/worklist`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_flat(params: WorklistFlatParams = {}): Promise<WorklistFlatResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${API_BASE}/api/v1/worklist/flat?${queryString}` : `${API_BASE}/api/v1/worklist/flat`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${API_BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chats(params: ChatsParams = {}): Promise<ChatsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${API_BASE}/api/v1/chats?${queryString}` : `${API_BASE}/api/v1/chats`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/filter-options`);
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

export async function get_user_preferences(): Promise<UserPreferencesResponse> {
  const res = await fetch(`${API_BASE}/api/v1/user/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_preferences(data: UserPreferencesUpdateRequest): Promise<UserPreferencesResponse> {
  const res = await fetch(`${API_BASE}/api/v1/user/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}