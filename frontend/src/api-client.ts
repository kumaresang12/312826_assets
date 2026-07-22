import type { 
  AuthResponse,
  UserResponse,
  UserUpdate,
  ExpenseCreate,
  ExpenseUpdate,
  ExpenseResponse,
  ExpenseListParams,
  ExpenseListResponse,
  CategoryCreate,
  CategoryUpdate,
  CategoryResponse,
  TagResponse,
  BudgetCreate,
  BudgetUpdate,
  BudgetResponse,
  ExpenseSummaryResponse,
  CategoryBreakdownResponse,
  ReportPeriod,
  ExportFormat
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function refresh_token(data: {
  refresh_token: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expenses(params: ExpenseListParams = {}): Promise<ExpenseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/expenses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_expense(data: ExpenseCreate): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_expense(id: string, data: ExpenseUpdate): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CategoryCreate): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: CategoryUpdate): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_tags(params: { search?: string } = {}): Promise<TagResponse[]> {
  const q = new URLSearchParams();
  if (params.search) q.set('search', params.search);
  const res = await fetch(`${BASE}/api/v1/tags?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_budgets(): Promise<BudgetResponse[]> {
  const res = await fetch(`${BASE}/api/v1/budgets`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_budget(data: BudgetCreate): Promise<BudgetResponse> {
  const res = await fetch(`${BASE}/api/v1/budgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_budget(id: string): Promise<BudgetResponse> {
  const res = await fetch(`${BASE}/api/v1/budgets/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_budget(id: string, data: BudgetUpdate): Promise<BudgetResponse> {
  const res = await fetch(`${BASE}/api/v1/budgets/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_budget(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/budgets/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_expense_summary(params: {
  period?: ReportPeriod;
  date_from?: string;
  date_to?: string;
} = {}): Promise<ExpenseSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_category_breakdown(params: {
  period?: ReportPeriod;
  date_from?: string;
  date_to?: string;
} = {}): Promise<CategoryBreakdownResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/categories?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_expenses(params: {
  format: ExportFormat;
  date_from?: string;
  date_to?: string;
  category_id?: string;
}): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_user_profile(): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_profile(data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}