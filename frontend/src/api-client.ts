import type { HealthResponse, WorklistResponse, FiltersResponse, UserProfile, WorklistParams, DashboardStatsResponse, ActivityListResponse, MarketplaceListResponse, MarketplaceListParams, FavoriteResponse, FavoriteCreateRequest, FavoriteListResponse, FavoriteListParams, ClientListResponse, ClientListParams, ProjectListResponse, ProjectListParams, ProjectDetailResponse, TaskResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
  if (limit !== undefined) {
    q.set('limit', String(limit));
  }
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/dashboard/activity?${queryString}` : `${BASE}/api/v1/dashboard/activity`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist(params: WorklistParams = {}): Promise<WorklistResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/worklist?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_filters(): Promise<FiltersResponse> {
  const res = await fetch(`${BASE}/api/v1/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${BASE}/api/v1/tasks/${task_id}/complete`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user_profile(): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/user/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: MarketplaceListParams = {}): Promise<MarketplaceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/marketplace/items?${queryString}` : `${BASE}/api/v1/marketplace/items`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/favorites?${queryString}` : `${BASE}/api/v1/favorites`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_favorite(data: FavoriteCreateRequest): Promise<FavoriteResponse> {
  const res = await fetch(`${BASE}/api/v1/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_favorite(favorite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/favorites/${favorite_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_clients(params: ClientListParams = {}): Promise<ClientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/clients?${queryString}` : `${BASE}/api/v1/clients`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const queryString = q.toString();
  const url = queryString ? `${BASE}/api/v1/projects?${queryString}` : `${BASE}/api/v1/projects`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}