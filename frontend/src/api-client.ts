import type {
  WorklistTaskListResponse,
  WorklistTaskListParams,
  GroupedWorklistResponse,
  GroupedWorklistParams,
  WorklistTask,
  TaskStatusUpdateRequest,
  FilterOptionsResponse,
  ClientListResponse,
  ClientListParams,
  Client,
  ClientCreateRequest,
  ClientUpdateRequest,
  ProjectListResponse,
  ProjectListParams,
  Project,
  ProjectDetailResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  DashboardStatsResponse,
  ActivityListResponse,
  MarketplaceItemListResponse,
  MarketplaceItemListParams,
  MarketplaceItemDetailResponse,
  ChatListResponse,
  ChatListParams,
  Chat,
  ChatDetailResponse,
  ChatCreateRequest,
  ChatMessageRequest,
  ChatMessageResponse,
  User,
  UserUpdateRequest,
  NotificationListResponse,
  NotificationListParams,
  Notification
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
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks_grouped(params: GroupedWorklistParams = {}): Promise<GroupedWorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTask> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_worklist_task_status(task_id: string, data: TaskStatusUpdateRequest): Promise<WorklistTask> {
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

export async function get_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_client(data: ClientCreateRequest): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_client(client_id: string, data: ClientUpdateRequest): Promise<Client> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(data: ProjectCreateRequest): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, data: ProjectUpdateRequest): Promise<Project> {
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

export async function toggle_project_favorite(project_id: string, is_favorite: boolean): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}/favorite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_favorite })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_project(project_id: string, archived: boolean): Promise<Project> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}/archive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ archived })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(limit?: number): Promise<ActivityListResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_items(params: MarketplaceItemListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_item(item_id: string): Promise<MarketplaceItemDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(data: ChatCreateRequest): Promise<Chat> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function archive_chat(chat_id: string, archived: boolean): Promise<Chat> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/archive`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ archived })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function send_chat_message(chat_id: string, data: ChatMessageRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_current_user(data: UserUpdateRequest): Promise<User> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ marked_count: number }> {
  const res = await fetch(`${BASE}/api/v1/notifications/read-all`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}