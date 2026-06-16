export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  TaskListResponse,
  TaskResponse,
  TaskStatusUpdateRequest,
  GroupedTasksResponse,
  ClientListResponse,
  ProjectListResponse,
  DashboardSummaryResponse,
  RecentActivityResponse,
  MarketplaceItemListResponse,
  MarketplaceItemResponse,
  UserProjectListResponse,
  UserProjectResponse,
  CreateProjectRequest,
  UpdateProjectRequest,
  FavoriteListResponse,
  FavoriteResponse,
  AddFavoriteRequest,
  ChatListResponse,
  ChatResponse,
  ChatDetailResponse,
  CreateChatRequest,
  UpdateChatRequest,
  UserProfileResponse
} from './types';

const API_BASE = `${BASE}/api/v1`;

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  view?: string;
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

export async function get_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_task_status(task_id: string, body: TaskStatusUpdateRequest): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface GroupedTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: string;
  clients_page?: number;
  clients_per_page?: number;
}

export async function get_tasks_grouped(params: GroupedTasksParams = {}): Promise<GroupedTasksResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/tasks/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clients(search?: string): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  const res = await fetch(`${API_BASE}/clients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_projects(search?: string, client_id?: string): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  if (search) q.set('search', search);
  if (client_id) q.set('client_id', client_id);
  const res = await fetch(`${API_BASE}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${API_BASE}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_recent_activity(limit?: number): Promise<RecentActivityResponse> {
  const q = new URLSearchParams();
  if (limit !== undefined) q.set('limit', String(limit));
  const res = await fetch(`${API_BASE}/dashboard/recent-activity?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface MarketplaceListParams {
  search?: string;
  category?: string;
  page?: number;
  page_size?: number;
}

export async function get_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_marketplace_item(item_id: string): Promise<MarketplaceItemResponse> {
  const res = await fetch(`${API_BASE}/marketplace/items/${item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface UserProjectListParams {
  search?: string;
  client_id?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export async function get_user_projects(params: UserProjectListParams = {}): Promise<UserProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/user-projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user_project(body: CreateProjectRequest): Promise<UserProjectResponse> {
  const res = await fetch(`${API_BASE}/user-projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user_project(project_id: string): Promise<UserProjectResponse> {
  const res = await fetch(`${API_BASE}/user-projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_project(project_id: string, body: UpdateProjectRequest): Promise<UserProjectResponse> {
  const res = await fetch(`${API_BASE}/user-projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user_project(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/user-projects/${project_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export interface FavoriteListParams {
  item_type?: string;
  page?: number;
  page_size?: number;
}

export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_favorite(body: AddFavoriteRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${favorite_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export interface ChatListParams {
  search?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}

export async function get_chats(params: ChatListParams = {}): Promise<ChatListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (typeof v === 'boolean') q.set(k, String(v));
    else q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/chats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_chat(body: CreateChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chat(chat_id: string): Promise<ChatDetailResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_chat(chat_id: string, body: UpdateChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_chat(chat_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chats/${chat_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_user_profile(): Promise<UserProfileResponse> {
  const res = await fetch(`${API_BASE}/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}