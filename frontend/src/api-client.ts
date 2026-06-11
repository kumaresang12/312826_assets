import type {
  Client, Project, ProjectCreate, ProjectListResponse, ProjectListParams,
  WorklistTask, WorklistTaskStatusUpdate, WorklistTaskListResponse, WorklistTaskListParams,
  WorklistSummary, MarketplaceItem, MarketplaceItemListResponse, MarketplaceListParams,
  Favorite, FavoriteCreate, Notification, Chat, ChatCreate
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

function buildQuery(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (Array.isArray(v)) v.forEach(item => q.append(k, String(item)));
    else q.set(k, String(v));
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
  return handle(await fetch(`${API}/health`));
}

export async function list_clients(): Promise<Client[]> {
  return handle(await fetch(`${API}/clients`));
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  return handle(await fetch(`${API}/projects${buildQuery(params as Record<string, unknown>)}`));
}
export async function create_project(body: ProjectCreate): Promise<Project> {
  return handle(await fetch(`${API}/projects`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
}
export async function get_project(project_id: string): Promise<Project> {
  return handle(await fetch(`${API}/projects/${project_id}`));
}
export async function update_project(project_id: string, body: ProjectCreate): Promise<Project> {
  return handle(await fetch(`${API}/projects/${project_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
}
export async function delete_project(project_id: string): Promise<void> {
  return handle(await fetch(`${API}/projects/${project_id}`, { method: 'DELETE' }));
}

export async function list_worklist_tasks(params: WorklistTaskListParams = {}): Promise<WorklistTaskListResponse> {
  return handle(await fetch(`${API}/worklist/tasks${buildQuery(params as Record<string, unknown>)}`));
}
export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  return handle(await fetch(`${API}/worklist/tasks/${task_id}`));
}
export async function update_worklist_task_status(task_id: string, body: WorklistTaskStatusUpdate): Promise<WorklistTask> {
  return handle(await fetch(`${API}/worklist/tasks/${task_id}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
}
export async function get_worklist_summary(): Promise<WorklistSummary> {
  return handle(await fetch(`${API}/worklist/summary`));
}

export async function list_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceItemListResponse> {
  return handle(await fetch(`${API}/marketplace/items${buildQuery(params as Record<string, unknown>)}`));
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  return handle(await fetch(`${API}/marketplace/items/${item_id}`));
}

export async function list_favorites(): Promise<Favorite[]> {
  return handle(await fetch(`${API}/favorites`));
}
export async function create_favorite(body: FavoriteCreate): Promise<Favorite> {
  return handle(await fetch(`${API}/favorites`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
}
export async function delete_favorite(favorite_id: string): Promise<void> {
  return handle(await fetch(`${API}/favorites/${favorite_id}`, { method: 'DELETE' }));
}

export async function list_notifications(): Promise<Notification[]> {
  return handle(await fetch(`${API}/notifications`));
}
export async function mark_notification_read(notification_id: string, is_read: boolean = true): Promise<Notification> {
  return handle(await fetch(`${API}/notifications/${notification_id}/read`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_read })
  }));
}

export async function list_chats(): Promise<Chat[]> {
  return handle(await fetch(`${API}/chats`));
}
export async function create_chat(body: ChatCreate): Promise<Chat> {
  return handle(await fetch(`${API}/chats`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }));
}
export async function delete_chat(chat_id: string): Promise<void> {
  return handle(await fetch(`${API}/chats/${chat_id}`, { method: 'DELETE' }));
}