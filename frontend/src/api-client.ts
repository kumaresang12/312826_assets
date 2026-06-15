export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type {
  Task,
  TaskCreate,
  TaskUpdate,
  TaskListParams,
  TaskListResponse,
  Client,
  ClientCreate,
  ClientUpdate,
  ClientListResponse,
  Project,
  ProjectDetail,
  ProjectCreate,
  ProjectUpdate,
  ProjectListResponse,
  Step,
  StepCreate,
  StepUpdate,
  StepListResponse,
  MarketplaceItem,
  MarketplaceListResponse,
  Favorite,
  FavoriteCreate,
  FavoriteListResponse,
  Chat,
  ChatDetail,
  ChatCreate,
  ChatUpdate,
  ChatListResponse,
  Message,
  MessageCreate,
  DashboardStats,
  User,
  AssignmentHistory
} from './types';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_task(data: TaskCreate): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task(id: string): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_task(id: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_task(id: string): Promise<Task> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/complete`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_task_assignment_history(id: string): Promise<{ items: AssignmentHistory[] }> {
  const res = await fetch(`${BASE}/api/v1/tasks/${id}/assignment-history`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_tasks(format: 'csv' | 'json' = 'csv'): Promise<Blob | Task[]> {
  const res = await fetch(`${BASE}/api/v1/tasks/export?format=${format}`);
  if (!res.ok) throw new Error(await res.text());
  if (format === 'csv') return res.blob();
  return res.json();
}
export async function get_clients(params: { search?: string; page?: number; page_size?: number } = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_client(data: ClientCreate): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_client(id: string): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_client(id: string, data: ClientUpdate): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_client(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clients/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_projects(params: { search?: string; client_id?: string; status?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(id: string): Promise<ProjectDetail> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(id: string, data: ProjectUpdate): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_project(id: string): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_steps(params: { project_id?: string; page?: number; page_size?: number } = {}): Promise<StepListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/steps?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_step(data: StepCreate): Promise<Step> {
  const res = await fetch(`${BASE}/api/v1/steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_step(id: string): Promise<Step> {
  const res = await fetch(`${BASE}/api/v1/steps/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_step(id: string, data: StepUpdate): Promise<Step> {
  const res = await fetch(`${BASE}/api/v1/steps/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_step(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/steps/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_marketplace_items(params: { search?: string; category?: string; page?: number; page_size?: number } = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/marketplace?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_item(id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${BASE}/api/v1/marketplace/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: { item_type?: string; page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_favorite(data: FavoriteCreate): Promise<Favorite> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_favorite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_chats(params: { search?: string; is_archived?: boolean; project_id?: string; page?: number; page_size?: number } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_chat(data: ChatCreate = {}): Promise<Chat> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chat(id: string): Promise<ChatDetail> {
  const res = await fetch(`${BASE}/api/v1/chats/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_chat(id: string, data: ChatUpdate): Promise<Chat> {
  const res = await fetch(`${BASE}/api/v1/chats/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_chat(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/chats/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function archive_chat(id: string): Promise<Chat> {
  const res = await fetch(`${BASE}/api/v1/chats/${id}/archive`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_message(chatId: string, data: MessageCreate): Promise<Message> {
  const res = await fetch(`${BASE}/api/v1/chats/${chatId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_current_user(): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_users(params: { search?: string; role?: string } = {}): Promise<{ items: User[] }> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}