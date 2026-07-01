import type { UserListResponse, UserResponse, UserCreateRequest, UserUpdateRequest, UserListParams, AccountListResponse, AccountResponse, AccountListParams, TransactionListResponse, TransactionResponse, TransactionListParams, DashboardSummaryResponse, PreferencesResponse, PreferencesUpdateRequest } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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
export async function get_account(account_id: string): Promise<AccountResponse> {
  const res = await fetch(`${BASE}/api/v1/accounts/${account_id}`);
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
export async function get_transaction(transaction_id: string): Promise<TransactionResponse> {
  const res = await fetch(`${BASE}/api/v1/transactions/${transaction_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_preferences(): Promise<PreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/preferences`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_preferences(data: PreferencesUpdateRequest): Promise<PreferencesResponse> {
  const res = await fetch(`${BASE}/api/v1/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}