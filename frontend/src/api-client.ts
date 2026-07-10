import type {
  WorkItemResponse,
  WorkItemCreate,
  WorkItemUpdate,
  WorkItemStatusUpdate,
  WorkItemListParams,
  WorkItemListResponse,
  WorkItemStatsResponse,
  CategoryResponse,
  CategoryCreate,
  CategoryUpdate,
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_work_items(params: WorkItemListParams = {}): Promise<WorkItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/work-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_work_item(data: WorkItemCreate): Promise<WorkItemResponse> {
  const res = await fetch(`${API_BASE}/work-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_work_items_stats(): Promise<WorkItemStatsResponse> {
  const res = await fetch(`${API_BASE}/work-items/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_work_item(id: string): Promise<WorkItemResponse> {
  const res = await fetch(`${API_BASE}/work-items/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_work_item(id: string, data: WorkItemUpdate): Promise<WorkItemResponse> {
  const res = await fetch(`${API_BASE}/work-items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_work_item(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/work-items/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_work_item_status(id: string, data: WorkItemStatusUpdate): Promise<WorkItemResponse> {
  const res = await fetch(`${API_BASE}/work-items/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_category(data: CategoryCreate): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_category(id: string, data: CategoryUpdate): Promise<CategoryResponse> {
  const res = await fetch(`${API_BASE}/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}