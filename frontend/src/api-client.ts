import type { 
  Account, 
  CreateAccountRequest, 
  UpdateAccountRequest, 
  AccountListResponse, 
  AccountListParams,
  Transaction, 
  TransactionListResponse, 
  TransactionListParams,
  Payment, 
  CreatePaymentRequest,
  UserProfile, 
  UpdateProfileRequest,
  AdminUser, 
  UpdateAdminUserRequest, 
  AdminUserListResponse, 
  AdminUserListParams,
  DashboardSummary 
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_accounts(params: AccountListParams = {}): Promise<AccountListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/accounts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_account(data: CreateAccountRequest): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_account(id: string): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_account(id: string, data: UpdateAccountRequest): Promise<Account> {
  const res = await fetch(`${BASE}/api/v1/accounts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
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

export async function get_transaction(id: string): Promise<Transaction> {
  const res = await fetch(`${BASE}/api/v1/transactions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: CreatePaymentRequest): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payment(id: string): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function confirm_payment(id: string, data: { otp: string }): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments/${id}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_profile(): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/profile`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_profile(data: UpdateProfileRequest): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/v1/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function change_password(data: { current_password: string; new_password: string }): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/security/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admin_users(params: AdminUserListParams = {}): Promise<AdminUserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_admin_user(id: string, data: UpdateAdminUserRequest): Promise<AdminUser> {
  const res = await fetch(`${BASE}/api/v1/admin/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}