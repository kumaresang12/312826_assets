import type {
  WorkItemResponse,
  WorkItemDetailResponse,
  WorkItemListResponse,
  WorkItemSummaryResponse,
  WorkItemCreateRequest,
  WorkItemUpdateRequest,
  StatusUpdateRequest,
  StatusHistoryResponse,
  CategoryResponse,
  CategoryCreateRequest,
  CategoryUpdateRequest,
  WorkItemListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_work_items(params: WorkItemListParams = {}): Promise<WorkItemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/work-items?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_work_item(data: WorkItemCreateRequest): Promise<WorkItemResponse> {
  const res = await fetch(`${BASE}/api/v1/work-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_work_items_summary(): Promise<WorkItemSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/work-items/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_work_item(work_item_id: string): Promise<WorkItemDetailResponse> {
  const res = await fetch(`${BASE}/api/v1/work-items/${work_item_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_work_item(work_item_id: string, data: WorkItemUpdateRequest): Promise<WorkItemResponse> {
  const res = await fetch(`${BASE}/api/v1/work-items/${work_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_work_item(work_item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/work-items/${work_item_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function update_work_item_status(work_item_id: string, data: StatusUpdateRequest): Promise<WorkItemResponse> {
  const res = await fetch(`${BASE}/api/v1/work-items/${work_item_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_work_item_history(work_item_id: string): Promise<StatusHistoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/work-items/${work_item_id}/history`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_category(category_id: string): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(category_id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(category_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${category_id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}