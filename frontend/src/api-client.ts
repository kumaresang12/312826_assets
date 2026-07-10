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

export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_flat(params: WorklistFlatParams = {}): Promise<WorklistFlatResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist/flat?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${BASE}/api/v1/filter-options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chats(params: ChatsParams = {}): Promise<ChatsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_preferences(): Promise<UserPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_preferences(data: UserPreferencesUpdateRequest): Promise<UserPreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me/preferences`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}