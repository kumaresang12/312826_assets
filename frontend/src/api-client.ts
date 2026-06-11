import type {
  Client, Project, ProjectCreate, ProjectUpdate, PaginatedProjects, Step,
  WorklistTask, PaginatedWorklistTasks, WorklistTaskParams, GroupedWorklistResponse,
  WorklistFilterOptions, DashboardSummary, MarketplaceItem, PaginatedMarketplaceItems,
  MarketplaceCategory, Favorite, FavoriteCreate, Notification, NotificationList,
  GlobalSearchResults, UserPreferences, UserPreferencesUpdate, Chat, ChatCreate,
  TaskStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json' }, ...init });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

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

export async function health_check(): Promise<{ status: string }> { return req('/health'); }

export async function get_clients(search?: string): Promise<Client[]> {
  return req(`/clients${buildQuery({ search })}`);
}

export async function get_projects(params: { search?: string; client_id?: string; page?: number; page_size?: number } = {}): Promise<PaginatedProjects> {
  return req(`/projects${buildQuery(params as Record<string, unknown>)}`);
}
export async function create_project(body: ProjectCreate): Promise<Project> {
  return req('/projects', { method: 'POST', body: JSON.stringify(body) });
}
export async function get_project(project_id: string): Promise<Project> { return req(`/projects/${project_id}`); }
export async function update_project(project_id: string, body: ProjectUpdate): Promise<Project> {
  return req(`/projects/${project_id}`, { method: 'PUT', body: JSON.stringify(body) });
}
export async function delete_project(project_id: string): Promise<void> {
  return req(`/projects/${project_id}`, { method: 'DELETE' });
}

export async function get_steps(params: { project_id?: string; search?: string } = {}): Promise<Step[]> {
  return req(`/steps${buildQuery(params as Record<string, unknown>)}`);
}

export async function get_worklist_tasks(params: WorklistTaskParams = {}): Promise<PaginatedWorklistTasks> {
  return req(`/worklist/tasks${buildQuery(params as Record<string, unknown>)}`);
}
export async function get_worklist_grouped(params: Omit<WorklistTaskParams, 'view' | 'sort_by' | 'order'> = {}): Promise<GroupedWorklistResponse> {
  return req(`/worklist/grouped${buildQuery(params as Record<string, unknown>)}`);
}
export async function get_worklist_task(task_id: string): Promise<WorklistTask> { return req(`/worklist/tasks/${task_id}`); }
export async function update_worklist_task_status(task_id: string, status: TaskStatus): Promise<WorklistTask> {
  return req(`/worklist/tasks/${task_id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
}
export async function get_worklist_filter_options(): Promise<WorklistFilterOptions> {
  return req('/worklist/filters/options');
}

export async function get_dashboard_summary(): Promise<DashboardSummary> { return req('/dashboard/summary'); }

export async function get_marketplace_items(params: { search?: string; category?: MarketplaceCategory[]; page?: number; page_size?: number } = {}): Promise<PaginatedMarketplaceItems> {
  return req(`/marketplace/items${buildQuery(params as Record<string, unknown>)}`);
}
export async function get_marketplace_item(item_id: string): Promise<MarketplaceItem> { return req(`/marketplace/items/${item_id}`); }

export async function get_favorites(type?: 'project' | 'marketplace_item' | 'task'): Promise<Favorite[]> {
  return req(`/favorites${buildQuery({ type })}`);
}
export async function create_favorite(body: FavoriteCreate): Promise<Favorite> {
  return req('/favorites', { method: 'POST', body: JSON.stringify(body) });
}
export async function delete_favorite(favorite_id: string): Promise<void> {
  return req(`/favorites/${favorite_id}`, { method: 'DELETE' });
}

export async function get_notifications(unread_only?: boolean): Promise<NotificationList> {
  return req(`/notifications${buildQuery({ unread_only })}`);
}
export async function mark_notification_read(notification_id: string, read: boolean): Promise<Notification> {
  return req(`/notifications/${notification_id}/read`, { method: 'PATCH', body: JSON.stringify({ read }) });
}

export async function global_search(q: string): Promise<GlobalSearchResults> {
  return req(`/global/search${buildQuery({ q })}`);
}

export async function get_user_preferences(): Promise<UserPreferences> { return req('/user/preferences'); }
export async function update_user_preferences(body: UserPreferencesUpdate): Promise<UserPreferences> {
  return req('/user/preferences', { method: 'PUT', body: JSON.stringify(body) });
}

export async function get_chats(): Promise<Chat[]> { return req('/chats'); }
export async function create_chat(body: ChatCreate): Promise<Chat> {
  return req('/chats', { method: 'POST', body: JSON.stringify(body) });
}
export async function delete_chat(chat_id: string): Promise<void> {
  return req(`/chats/${chat_id}`, { method: 'DELETE' });
}