import type { 
  TransactionRequest, 
  TransactionResponse, 
  TransactionListParams, 
  TransactionListResponse,
  CategoryRequest,
  CategoryResponse,
  CategoryListParams,
  CategoryListResponse,
  MonthlySummaryResponse,
  ChartDataResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transactions(params: TransactionListParams = {}): Promise<TransactionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/transactions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_transaction(data: TransactionRequest): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_transaction(id: string): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_monthly_summary(params: { month?: string } = {}): Promise<MonthlySummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/monthly-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chart_data(params: { months?: string } = {}): Promise<ChartDataResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/chart-data?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_categories(params: CategoryListParams = {}): Promise<CategoryListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/categories?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: CategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}