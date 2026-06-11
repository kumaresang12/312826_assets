import type {
  Client, ClientListParams, Project, ProjectCreateInput, ProjectUpdateInput, ProjectListResponse, ProjectListParams,
  WorklistTask, WorklistTaskListResponse, WorklistTaskListParams, WorklistTaskStatusUpdateInput,
  WorklistGroupedResponse, WorklistGroupedParams, DashboardSummary,
  MarketplaceItem, MarketplaceListResponse, MarketplaceListParams,
  Favorite, FavoriteCreateInput, FavoriteListResponse, FavoriteListParams,
  Notification, NotificationReadUpdateInput, NotificationListResponse, NotificationListParams,
  Chat, ChatCreateInput, ChatListResponse, ChatListParams,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = '';

function buildQuery(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (Array.isArray(v)) { v.forEach(item => { if (item !== undefined && item !== null && item !== '') q.append(k, String(item)); }); }
    else { q.set(k, String(v)); }
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  return handle(res);
}
export async function list_clients(params: ClientListParams = {}): Promise<Client[]> {
  const res = await fetch(`${API_BASE}/api/v1/clients${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/projects${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function create_project(body: ProjectCreateInput): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`);
  return handle(res);
}
export async function update_project(project_id: string, body: ProjectUpdateInput): Promise<Project> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  return handle(res);
}
export async function list_worklist_tasks(params: WorklistTaskListParams = {}): Promise<WorklistTaskListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${task_id}`);
  return handle(res);
}
export async function update_worklist_task_status(task_id: string, body: WorklistTaskStatusUpdateInput): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/${task_id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function list_worklist_grouped_by_client(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const res = await fetch(`${API_BASE}/api/v1/worklist/grouped${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/summary`);
  return handle(res);
}
export async function list_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  const res = await fetch(`${API_BASE}/api/v1/marketplace/${item_id}`);
  return handle(res);
}
export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/favorites${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function create_favorite(body: FavoriteCreateInput): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/api/v1/favorites`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function delete_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  return handle(res);
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/notifications${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function mark_notification_read(notification_id: string, body: NotificationReadUpdateInput): Promise<Notification> {
  const res = await fetch(`${API_BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function list_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const res = await fetch(`${API_BASE}/api/v1/chats${buildQuery(params as Record<string, unknown>)}`);
  return handle(res);
}
export async function create_chat(body: ChatCreateInput): Promise<Chat> {
  const res = await fetch(`${API_BASE}/api/v1/chats`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return handle(res);
}
export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  return handle(res);
}