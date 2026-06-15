import type {
  WorklistTaskListResponse,
  WorklistTaskResponse,
  TaskStatusUpdateRequest,
  WorklistFiltersResponse,
  WorklistTaskListParams,
  GroupedWorklistResponse,
  ClientListResponse,
  ClientResponse,
  ClientCreateRequest,
  ClientUpdateRequest,
  ProjectListResponse,
  ProjectResponse,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ProjectDetailResponse,
  StepListResponse,
  StepResponse,
  StepCreateRequest,
  StepUpdateRequest,
  TaskListResponse,
  TaskResponse,
  TaskCreateRequest,
  TaskUpdateRequest,
  DashboardSummaryResponse,
  RecentActivityResponse,
  MarketplaceItemListResponse,
  MarketplaceItemDetailResponse,
  FavoriteListResponse,
  FavoriteResponse,
  FavoriteCreateRequest,
  ChatListResponse,
  ChatResponse,
  ChatCreateRequest,
  ChatUpdateRequest,
  ChatDetailResponse,
  ChatArchiveRequest,
  ChatMessageCreateRequest,
  ChatMessageResponse,
  UserProfileResponse,
  UserProfileUpdateRequest,
  NotificationListResponse,
  NotificationResponse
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
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks_grouped(params: { search?: string; client_id?: string; project_id?: string; task_type?: string; clients_per_page?: number } = {}): Promise<GroupedWorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<WorklistTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/tasks/${task_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_filters(): Promise<WorklistFiltersResponse> {
  const res = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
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

export async function create_client(body: ClientCreateRequest): Promise<ClientResponse> {
  const res = await fetch(`${BASE}/api/v1/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_client(client_id: string): Promise<ClientResponse> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_client(client_id: string, body: ClientUpdateRequest): Promise<ClientResponse> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_client(client_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clients/${client_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_projects(params: { search?: string; client_id?: string; status?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project(body: ProjectCreateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<ProjectDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, body: ProjectUpdateRequest): Promise<ProjectResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_project_steps(project_id: string): Promise<StepListResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}/steps`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_project_step(project_id: string, body: StepCreateRequest): Promise<StepResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}/steps`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_step(step_id: string): Promise<StepResponse> {
  const res = await fetch(`${BASE}/api/v1/steps/${step_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_step(step_id: string, body: StepUpdateRequest): Promise<StepResponse> {
  const res = await fetch(`${BASE}/api/v1/steps/${step_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_step(step_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/steps/${step_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_tasks(params: { step_id?: string; assignee_id?: string; task_type?: string; is_completed?: boolean; page?: number; page_size?: number } = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && v === '') return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(body: TaskCreateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(task_id: string, body: TaskUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(params: { limit?: number } = {}): Promise<RecentActivityResponse> {
  const q = new URLSearchParams();
  if (params.limit !== undefined) q.set('limit', String(params.limit));
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_items(params: { search?: string; category?: string; is_featured?: boolean; sort_by?: string; page?: number; page_size?: number } = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && v === '') return;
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

export async function get_favorites(params: { entity_type?: string; page?: number; page_size?: number } = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(body: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_chats(params: { search?: string; is_archived?: boolean; page?: number; page_size?: number } = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && v === '') return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(body: ChatCreateRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_chat(chat_id: string, body: ChatUpdateRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function send_chat_message(chat_id: string, body: ChatMessageCreateRequest): Promise<ChatMessageResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function archive_chat(chat_id: string, body: ChatArchiveRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/v1/chats/${chat_id}/archive`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_current_user(body: UserProfileUpdateRequest): Promise<UserProfileResponse> {
  const res = await fetch(`${BASE}/api/v1/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notifications(params: { is_read?: boolean; page?: number; page_size?: number } = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && v === '') return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/read`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_all_notifications_read(): Promise<{ updated_count: number }> {
  const res = await fetch(`${BASE}/api/v1/notifications/read-all`, { method: 'PATCH' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}