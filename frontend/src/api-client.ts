import type { Task, TaskListParams, TaskListResponse, TaskStatusUpdate, GroupedTasksResponse, TaskFilterOptions, Client, ClientCreate, ClientUpdate, ClientListResponse, Project, ProjectCreate, ProjectUpdate, ProjectListResponse, DashboardStats, RecentActivityResponse, MarketplaceItem, MarketplaceItemListResponse, InstallMarketplaceItem, InstalledItem, Favorite, FavoriteCreate, FavoriteListResponse, Chat, ChatCreate, ChatUpdate, ChatListResponse, ChatMessage, ChatMessageCreate, ChatMessageListResponse, Notification, NotificationListResponse, UserProfile, UserProfileUpdate, UserPreferences, UserPreferencesUpdate } from './types';
const API_BASE = '';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(task_id: string, data: TaskStatusUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks_grouped(params: { search?: string; client_id?: string; project_id?: string; task_type?: string; page?: number; page_size?: number } = {}): Promise<GroupedTasksResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task_filter_options(): Promise<TaskFilterOptions> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/tasks/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clients(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: { search?: string; client_id?: string; status?: string; is_favorite?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && String(v) !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_project_favorite(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/projects/${project_id}/favorite`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<RecentActivityResponse> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: { search?: string; category?: string; is_featured?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && String(v) !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function install_marketplace_item(item_id: string, data: InstallMarketplaceItem): Promise<InstalledItem> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/marketplace/items/${item_id}/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: { type?: string; page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_chats(params: { search?: string; project_id?: string; is_archived?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && String(v) !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data: ChatCreate): Promise<Chat> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_chat(chat_id: string, data: ChatUpdate): Promise<Chat> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function toggle_chat_archive(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}/archive`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat_messages(chat_id: string, params: { page?: number; page_size?: number } = {}): Promise<ChatMessageListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && String(v) !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}/messages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_chat_message(chat_id: string, data: ChatMessageCreate): Promise<ChatMessage> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && String(v) !== '') q.set(k, String(v)); });
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/notifications/read-all`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user_profile(): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user_profile(data: UserProfileUpdate): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/user/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user_preferences(): Promise<UserPreferences> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/user/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user_preferences(data: UserPreferencesUpdate): Promise<UserPreferences> {
  const res = await fetch(`${API_BASE}${import.meta.env.BASE_URL}/api/v1/user/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}