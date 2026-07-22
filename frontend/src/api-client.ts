import type { 
  CreateUserRequest, UpdateUserRequest, UserResponse,
  CreateExpenseRequest, UpdateExpenseRequest, ExpenseResponse, ExpenseListResponse, ExpenseListParams,
  CreateCategoryRequest, UpdateCategoryRequest, CategoryResponse,
  CreateGroupRequest, UpdateGroupRequest, GroupResponse,
  AddGroupMemberRequest, GroupMemberResponse,
  CreateSettlementRequest, SettlementResponse, SettlementListParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: CreateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UpdateUserRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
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

export async function create_expense(data: CreateExpenseRequest): Promise<ExpenseResponse> {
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

export async function update_expense(id: string, data: UpdateExpenseRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_categories(): Promise<CategoryResponse[]> {
  const res = await fetch(`${BASE}/api/v1/categories`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_category(data: CreateCategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_category(id: string, data: UpdateCategoryRequest): Promise<CategoryResponse> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_category(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/categories/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_groups(): Promise<GroupResponse[]> {
  const res = await fetch(`${BASE}/api/v1/groups`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_group(data: CreateGroupRequest): Promise<GroupResponse> {
  const res = await fetch(`${BASE}/api/v1/groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_group(id: string): Promise<GroupResponse> {
  const res = await fetch(`${BASE}/api/v1/groups/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_group(id: string, data: UpdateGroupRequest): Promise<GroupResponse> {
  const res = await fetch(`${BASE}/api/v1/groups/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_group_member(id: string, data: AddGroupMemberRequest): Promise<GroupMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/groups/${id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settlements(params: SettlementListParams = {}): Promise<SettlementResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/settlements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_settlement(data: CreateSettlementRequest): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_settlement(id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}/approve`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}