export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type {
  ErrorResponse,
  User,
  CreateUserInput,
  UpdateUserInput,
  Calculation,
  CreateCalculationInput,
  AuthResponse,
  CalculationResponse,
  CalculatorState,
  MemoryResponse,
  CalculationHistoryResponse,
  CalculationHistoryParams,
  LoginRequest,
  RefreshTokenRequest,
  MemoryValueRequest,
  ChangePasswordRequest
} from './types';

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function register_user(data: CreateUserInput): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: LoginRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_user(): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function refresh_token(data: RefreshTokenRequest): Promise<AuthResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function calculate(data: CreateCalculationInput): Promise<CalculationResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/calculate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function clear_calculator(): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/clear`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_calculator_state(): Promise<CalculatorState> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/state`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_memory_value(): Promise<MemoryResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/memory`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function memory_add(data: MemoryValueRequest): Promise<MemoryResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/memory/add`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function memory_subtract(data: MemoryValueRequest): Promise<MemoryResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/memory/subtract`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function memory_clear(): Promise<MemoryResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/memory/clear`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculation_history(params: CalculationHistoryParams = {}): Promise<CalculationHistoryResponse> {
  const token = localStorage.getItem('access_token');
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/calculator/history?${q}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_calculation(id: string): Promise<Calculation> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/history/${id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_calculation(id: string): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/history/${id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function reuse_calculation(id: string): Promise<CalculationResponse> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/calculator/history/${id}/reuse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_calculation_history(params: Partial<CalculationHistoryParams> = {}): Promise<string> {
  const token = localStorage.getItem('access_token');
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/calculator/history/export?${q}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.text();
}

export async function get_user_profile(): Promise<User> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/user/profile`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user_profile(data: UpdateUserInput): Promise<User> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/user/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function change_password(data: ChangePasswordRequest): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/user/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function delete_user_account(): Promise<void> {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`${BASE}/api/v1/user/delete`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error(await res.text());
}