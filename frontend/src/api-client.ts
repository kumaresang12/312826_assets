import type {
  WorklistResponse,
  WorklistGroupedResponse,
  WorklistTask,
  WorklistTaskDetail,
  TaskCompletionRequest,
  TaskListResponse,
  Task,
  TaskCreateRequest,
  TaskUpdateRequest,
  TaskAssignment,
  TaskAssignRequest,
  BulkAssignRequest,
  BulkAssignResponse,
  ProjectListResponse,
  Project,
  ProjectCreateRequest,
  ProjectUpdateRequest,
  ClientListResponse,
  Client,
  TeamMemberListResponse,
  User,
  DashboardStats,
  ActivityItem,
  MarketplaceListResponse,
  MarketplaceItem,
  FavoriteListResponse,
  Favorite,
  FavoriteCreateRequest,
  ChatListResponse,
  Chat,
  ChatDetail,
  ChatCreateRequest,
  ChatArchiveRequest,
  FilterOptions,
  WorklistListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_tasks(params: WorklistListParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_grouped(params: {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: 'Review' | 'Approval' | 'Input Required';
  clients_per_page?: number;
} = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function toggle_task_completion(task_id: string, body: TaskCompletionRequest): Promise<WorklistTask> {
  const res = await fetch(`${API_BASE}/worklist/${task_id}/complete`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_worklist_task(task_id: string): Promise<WorklistTaskDetail> {
  const res = await fetch(`${API_BASE}/worklist/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_tasks(params: {
  project_id?: string;
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  page?: number;
  page_size?: number;
} = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_task(body: TaskCreateRequest): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task(task_id: string): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task(task_id: string, body: TaskUpdateRequest): Promise<Task> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_task(task_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function bulk_assign_tasks(body: BulkAssignRequest): Promise<BulkAssignResponse> {
  const res = await fetch(`${API_BASE}/tasks/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_task_assignments(task_id: string): Promise<TaskAssignment[]> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function assign_task(task_id: string, body: TaskAssignRequest): Promise<TaskAssignment> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function unassign_task(task_id: string, user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/assignments/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_projects(params: {
  search?: string;
  client_id?: string;
  page?: number;
  page_size?: number;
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

export async function create_project(body: ProjectCreateRequest): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_project(project_id: string): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_project(project_id: string, body: ProjectUpdateRequest): Promise<Project> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_clients(params: {
  search?: string;
  page?: number;
  page_size?: number;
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

export async function get_client(client_id: string): Promise<Client> {
  const res = await fetch(`${API_BASE}/clients/${client_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_team_members(params: {
  search?: string;
  project_id?: string;
  page?: number;
  page_size?: number;
} = {}): Promise<TeamMemberListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/users/team?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_current_user(): Promise<User> {
  const res = await fetch(`${API_BASE}/users/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(limit?: number): Promise<ActivityItem[]> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_items(params: {
  search?: string;
  category?: 'ai_starter' | 'template' | 'integration' | 'tool';
  page?: number;
  page_size?: number;
} = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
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
  type?: 'project' | 'chat' | 'marketplace_item';
  page?: number;
  page_size?: number;
} = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(body: FavoriteCreateRequest): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_chats(params: {
  project_id?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
} = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(body: ChatCreateRequest): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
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

export async function toggle_chat_archive(chat_id: string, body: ChatArchiveRequest): Promise<Chat> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}/archive`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_filter_options(): Promise<FilterOptions> {
  const res = await fetch(`${API_BASE}/filters/options`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}