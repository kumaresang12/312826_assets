import type {
  TaskListResponse,
  TaskResponse,
  TaskStatusUpdate,
  GroupedTaskListResponse,
  FilterOptionsResponse,
  ClientListResponse,
  ClientResponse,
  ClientCreate,
  ClientUpdate,
  ProjectListResponse,
  ProjectResponse,
  ProjectCreate,
  ProjectUpdate,
  FavoriteToggle,
  DashboardSummaryResponse,
  RecentActivityResponse,
  MarketplaceItemListResponse,
  MarketplaceItemResponse,
  FavoriteListResponse,
  ChatListResponse,
  ChatResponse,
  ChatCreate,
  ChatUpdate,
  ArchiveToggle,
  NotificationListResponse,
  NotificationResponse,
  WorklistTasksParams,
  WorklistGroupedParams
} from './types';
const API_BASE = '';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_tasks(params: WorklistTasksParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(task_id: string, data: TaskStatusUpdate): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_grouped(params: WorklistGroupedParams = {}): Promise<GroupedTaskListResponse> {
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
export async function get_worklist_filter_options(): Promise<FilterOptionsResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/filter-options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clients(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, data: ClientUpdate): Promise<ClientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: { search?: string; client_id?: string; is_favorite?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_project_favorite(project_id: string, data: FavoriteToggle): Promise<ProjectResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/favorite`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<RecentActivityResponse> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: { search?: string; category?: string; is_favorite?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function toggle_marketplace_item_favorite(item_id: string, data: FavoriteToggle): Promise<MarketplaceItemResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/items/${item_id}/favorite`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: { item_type?: string; page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chats(params: { search?: string; is_archived?: boolean; page?: number; page_size?: number } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data: ChatCreate = {}): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat(chat_id: string): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_chat(chat_id: string, data: ChatUpdate): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_chat_archive(chat_id: string, data: ArchiveToggle): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/archive`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_unread_notification_count(): Promise<{ count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/unread-count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ marked_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/mark-all-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}