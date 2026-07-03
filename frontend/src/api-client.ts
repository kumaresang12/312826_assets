import type { WorklistTaskListResponse, WorklistFiltersResponse, TaskResponse, HealthResponse, WorklistTaskListParams, WorklistGroupedResponse, WorklistGroupedParams, UserResponse, DashboardStatsResponse, RecentActivityResponse, MarketplaceItemListResponse, MarketplaceItemListParams, FavoriteListResponse, FavoriteListParams, FavoriteResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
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
export async function get_current_user(): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/me`);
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
  const res = await fetch(`${API_BASE}/worklist/tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_grouped(params: WorklistGroupedParams = {}): Promise<WorklistGroupedResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/worklist/grouped?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_worklist_filters(): Promise<WorklistFiltersResponse> {
  const res = await fetch(`${API_BASE}/worklist/filters`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function complete_task(task_id: string): Promise<TaskResponse> {
  const res = await fetch(`${API_BASE}/tasks/${task_id}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_marketplace_items(params: MarketplaceItemListParams = {}): Promise<MarketplaceItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/marketplace/items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_favorites(params: FavoriteListParams = {}): Promise<FavoriteListResponse> {
  const q = new URLSearchParams();
  if (params.page !== undefined) q.set('page', String(params.page));
  if (params.page_size !== undefined) q.set('page_size', String(params.page_size));
  const res = await fetch(`${API_BASE}/favorites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_project_to_favorites(project_id: string): Promise<FavoriteResponse> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/favorite`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_project_from_favorites(project_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${project_id}/favorite`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}