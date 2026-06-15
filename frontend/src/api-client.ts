import type {
  Client,
  ClientCreate,
  ClientUpdate,
  ClientListResponse,
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  Step,
  StepCreate,
  StepUpdate,
  StepListResponse,
  Task,
  TaskCreate,
  TaskUpdate,
  TaskListResponse,
  TaskListParams,
  TaskGroupedResponse,
  TaskDetail,
  User,
  UserListResponse,
  Chat,
  ChatCreate,
  ChatDetail,
  ChatListResponse,
  ChatMessage,
  ChatMessageCreate,
  MarketplaceItem,
  MarketplaceListResponse,
  Favorite,
  FavoriteCreate,
  FavoriteListResponse,
  DashboardStats,
  ActivityItem,
  NotificationListResponse,
  Notification,
  FilterOptions,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_clients(params: {
  search?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'created_at';
  order?: 'asc' | 'desc';
} = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(client_id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: {
  search?: string;
  client_id?: string;
  status?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
} = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_steps(params: {
  search?: string;
  project_id?: string;
  page?: number;
  page_size?: number;
  sort_by?: 'name' | 'order_index' | 'created_at';
  order?: 'asc' | 'desc';
} = {}): Promise<StepListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/steps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_step(data: StepCreate): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_step(step_id: string): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_step(step_id: string, data: StepUpdate): Promise<Step> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_step(step_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/steps/${step_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks_grouped(params: {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: string;
  clients_per_page?: number;
} = {}): Promise<TaskGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(task_id: string): Promise<TaskDetail> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(task_id: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/complete`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task_status(task_id: string, status: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_update_task_status(task_ids: string[], status: string): Promise<{ updated_count: number; tasks: Task[] }> {
  const res = await fetch(`${API_BASE}/tasks/bulk/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task_ids, status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_tasks(params: {
  format?: 'csv' | 'json';
  client_id?: string;
  project_id?: string;
  status?: string;
} = {}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_users(params: {
  search?: string;
  role?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chats(params: {
  search?: string;
  is_archived?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data: ChatCreate): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat(chat_id: string): Promise<ChatDetail> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_chat(chat_id: string): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_chat_message(chat_id: string, data: ChatMessageCreate): Promise<ChatMessage> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: {
  search?: string;
  category?: string;
  is_featured?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/marketplace/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: {
  entity_type?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_activity(limit: number = 10): Promise<ActivityItem[]> {
  const res = await fetch(`${API_BASE}/dashboard/recent-activity?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notifications(params: {
  is_read?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'boolean') {
      q.set(k, v ? 'true' : 'false');
    } else if (typeof v === 'number') {
      q.set(k, String(v));
    } else if (v !== '') {
      q.set(k, v);
    }
  });
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_filter_options(): Promise<FilterOptions> {
  const res = await fetch(`${API_BASE}/filters/options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}