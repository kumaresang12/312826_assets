import type {
  WorklistTaskListResponse,
  WorklistTaskResponse,
  TaskStatusUpdateRequest,
  WorklistTreeResponse,
  FilterOptionsResponse,
  WorklistTaskListParams,
  WorklistTreeParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
  const res = await fetch(`${BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks_tree(params: WorklistTreeParams = {}): Promise<WorklistTreeResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/tree?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<WorklistTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<import('./types').DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(params: { search?: string; page?: number; page_size?: number } = {}): Promise<import('./types').ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_client(client_id: string): Promise<import('./types').ClientResponse> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(params: { search?: string; client_id?: string; page?: number; page_size?: number } = {}): Promise<import('./types').ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<import('./types').ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: import('./types').ProjectCreateRequest): Promise<import('./types').ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: import('./types').ProjectUpdateRequest): Promise<import('./types').ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_marketplace_items(params: { search?: string; category?: string; page?: number; page_size?: number } = {}): Promise<import('./types').MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_item(item_id: string): Promise<import('./types').MarketplaceItemResponse> {
  const res = await fetch(`${BASE}/api/v1/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_favorites(params: { item_type?: string; page?: number; page_size?: number } = {}): Promise<import('./types').FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(data: import('./types').FavoriteCreateRequest): Promise<import('./types').FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_chats(params: { search?: string; is_archived?: boolean; page?: number; page_size?: number } = {}): Promise<import('./types').ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else if (v === '') {
      return;
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<import('./types').ChatDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: import('./types').ChatCreateRequest = {}): Promise<import('./types').ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_chat(chat_id: string, data: import('./types').ChatUpdateRequest): Promise<import('./types').ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function send_chat_message(chat_id: string, data: import('./types').ChatMessageCreateRequest): Promise<import('./types').ChatMessageResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_profile(): Promise<import('./types').UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<import('./types').NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<import('./types').NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${BASE}/api/v1/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}