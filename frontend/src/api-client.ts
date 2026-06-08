import type { WorklistTaskListResponse, WorklistTask, TaskStatusUpdate, WorklistGroupedResponse, FilterOptions, WorklistTaskListParams, WorklistGroupedParams, ClientListResponse, Client, ClientCreate, ClientUpdate, ProjectListResponse, Project, ProjectCreate, ProjectUpdate, ProjectListParams, DashboardStats, ActivityFeedResponse, MarketplaceItemListResponse, MarketplaceItem, MarketplaceListParams, FavoriteListResponse, Favorite, FavoriteCreate, NotificationListResponse, Notification, ChatListResponse, Chat, ChatCreate } from './types';
const API_BASE = '';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_tasks(params: WorklistTaskListParams = {}): Promise<WorklistTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_tasks_grouped(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_worklist_task_status(task_id: string, data: TaskStatusUpdate): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_filter_options(): Promise<FilterOptions> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/filter-options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clients(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit?: number): Promise<ActivityFeedResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/api/v1/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: { page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_unread_notification_count(): Promise<{ unread_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/unread-count`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/mark-all-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chats(params: { is_archived?: boolean; page?: number; page_size?: number } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data: ChatCreate): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}