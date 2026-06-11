import type {
  Client, Project, ProjectCreateRequest, ProjectUpdateRequest, ProjectListResponse, ProjectListParams,
  Step, WorklistTask, WorklistTaskStatusUpdateRequest, WorklistTaskListResponse, WorklistListParams,
  DashboardSummary, MarketplaceItem, MarketplaceListResponse, MarketplaceListParams,
  Favorite, FavoriteCreateRequest, FavoriteListResponse, FavoriteListParams,
  Chat, ChatCreateRequest, ChatUpdateRequest, ChatListResponse, ChatListParams,
  Notification, NotificationReadRequest, NotificationListResponse, NotificationListParams
} from './types';

const API_BASE = `${import.meta.env.BASE_URL}api/v1`.replace(/\/+/g, '/');

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

function buildQuery(params: Record<string, unknown>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export async function health_check(): Promise<{ status: string }> {
  return handle(await fetch(`${API_BASE}/health`));
}

export async function list_clients(search?: string): Promise<Client[]> {
  return handle(await fetch(`${API_BASE}/clients${buildQuery({ search })}`));
}

export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  return handle(await fetch(`${API_BASE}/projects${buildQuery(params as Record<string, unknown>)}`));
}

export async function create_project(body: ProjectCreateRequest): Promise<Project> {
  return handle(await fetch(`${API_BASE}/projects`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function get_project(project_id: string): Promise<Project> {
  return handle(await fetch(`${API_BASE}/projects/${project_id}`));
}

export async function update_project(project_id: string, body: ProjectUpdateRequest): Promise<Project> {
  return handle(await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function delete_project(project_id: string): Promise<void> {
  return handle(await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' }));
}

export async function list_steps(project_id?: string, search?: string): Promise<Step[]> {
  return handle(await fetch(`${API_BASE}/steps${buildQuery({ project_id, search })}`));
}

export async function list_worklist_tasks(params: WorklistListParams = {}): Promise<WorklistTaskListResponse> {
  return handle(await fetch(`${API_BASE}/worklist/tasks${buildQuery(params as Record<string, unknown>)}`));
}

export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  return handle(await fetch(`${API_BASE}/worklist/tasks/${task_id}`));
}

export async function update_worklist_task_status(task_id: string, body: WorklistTaskStatusUpdateRequest): Promise<WorklistTask> {
  return handle(await fetch(`${API_BASE}/worklist/tasks/${task_id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  return handle(await fetch(`${API_BASE}/dashboard/summary`));
}

export async function list_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  return handle(await fetch(`${API_BASE}/marketplace/items${buildQuery(params as Record<string, unknown>)}`));
}

export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> {
  return handle(await fetch(`${API_BASE}/marketplace/items/${item_id}`));
}

export async function list_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  return handle(await fetch(`${API_BASE}/favorites${buildQuery(params as Record<string, unknown>)}`));
}

export async function create_favorite(body: FavoriteCreateRequest): Promise<Favorite> {
  return handle(await fetch(`${API_BASE}/favorites`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function delete_favorite(favorite_id: string): Promise<void> {
  return handle(await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' }));
}

export async function list_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  return handle(await fetch(`${API_BASE}/chats${buildQuery(params as Record<string, unknown>)}`));
}

export async function create_chat(body: ChatCreateRequest): Promise<Chat> {
  return handle(await fetch(`${API_BASE}/chats`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function delete_chat(chat_id: string): Promise<void> {
  return handle(await fetch(`${API_BASE}/chats/${chat_id}`, { method: 'DELETE' }));
}

export async function update_chat(chat_id: string, body: ChatUpdateRequest): Promise<Chat> {
  return handle(await fetch(`${API_BASE}/chats/${chat_id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  return handle(await fetch(`${API_BASE}/notifications${buildQuery(params as Record<string, unknown>)}`));
}

export async function mark_notification_read(notification_id: string, body: NotificationReadRequest): Promise<Notification> {
  return handle(await fetch(`${API_BASE}/notifications/${notification_id}/read`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
}