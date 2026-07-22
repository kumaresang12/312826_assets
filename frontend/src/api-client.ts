export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type { 
  UserRegisterRequest, 
  UserResponse, 
  LoginRequest, 
  LoginResponse, 
  TwoFactorSetupResponse, 
  TwoFactorVerifyRequest,
  ExpenseCreateRequest,
  ExpenseUpdateRequest,
  ExpenseResponse,
  ExpenseListParams,
  ExpenseListResponse,
  ReceiptResponse,
  OcrResponse,
  CategoryCreateRequest,
  CategoryUpdateRequest,
  CategoryResponse,
  CategoryListResponse,
  WorkspaceCreateRequest,
  WorkspaceResponse,
  WorkspaceListResponse,
  WorkspaceMemberCreateRequest,
  WorkspaceMemberResponse,
  WorkspaceMemberListResponse
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: UserRegisterRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function setup_2fa(): Promise<TwoFactorSetupResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/2fa/setup`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_2fa(data: TwoFactorVerifyRequest): Promise<{ verified: boolean }> {
  const res = await fetch(`${BASE}/api/v1/auth/2fa/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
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

export async function create_expense(data: ExpenseCreateRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_expense(id: string): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_expense(id: string, data: ExpenseUpdateRequest): Promise<ExpenseResponse> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_expense(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/expenses/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function upload_receipt(file: File, expense_id?: string): Promise<ReceiptResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (expense_id) formData.append('expense_id', expense_id);
  
  const res = await fetch(`${BASE}/api/v1/receipts/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_receipt(id: string): Promise<ReceiptResponse> {
  const res = await fetch(`${BASE}/api/v1/receipts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_receipt(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/receipts/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function process_receipt_ocr(id: string): Promise<OcrResponse> {
  const res = await fetch(`${BASE}/api/v1/receipts/${id}/ocr`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_categories(): Promise<CategoryListResponse> {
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

export async function update_category(id: string, data: CategoryUpdateRequest): Promise<CategoryResponse> {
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

export async function get_workspaces(): Promise<WorkspaceListResponse> {
  const res = await fetch(`${BASE}/api/v1/workspaces`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_workspace(data: WorkspaceCreateRequest): Promise<WorkspaceResponse> {
  const res = await fetch(`${BASE}/api/v1/workspaces`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_workspace_members(id: string): Promise<WorkspaceMemberListResponse> {
  const res = await fetch(`${BASE}/api/v1/workspaces/${id}/members`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_workspace_member(id: string, data: WorkspaceMemberCreateRequest): Promise<WorkspaceMemberResponse> {
  const res = await fetch(`${BASE}/api/v1/workspaces/${id}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}