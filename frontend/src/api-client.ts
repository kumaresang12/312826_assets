import type {
  MigrationCreate,
  MigrationUpdate,
  MigrationResponse,
  MigrationListParams,
  MigrationListResponse,
  MigrationSummary,
  ValidationCreate,
  ValidationUpdate,
  ValidationResponse,
  ValidationListParams,
  ValidationListResponse,
  SignoffCreate,
  SignoffUpdate,
  SignoffResponse,
  SignoffListParams,
  SignoffListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_migrations(params: MigrationListParams = {}): Promise<MigrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_migration(data: MigrationCreate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration(id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_migration(id: string, data: MigrationUpdate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migrations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_migration_summary(id: string): Promise<MigrationSummary> {
  const res = await fetch(`${BASE}/api/v1/migrations/${id}/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_validations(params: ValidationListParams = {}): Promise<ValidationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/validations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_validation(data: ValidationCreate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_validation(id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_validation(id: string, data: ValidationUpdate): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_validation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function execute_validation(id: string): Promise<ValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/validations/${id}/execute`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_signoffs(params: SignoffListParams = {}): Promise<SignoffListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/signoffs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_signoff(data: SignoffCreate): Promise<SignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/signoffs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_signoff(id: string): Promise<SignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/signoffs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_signoff(id: string, data: SignoffUpdate): Promise<SignoffResponse> {
  const res = await fetch(`${BASE}/api/v1/signoffs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_signoff(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/signoffs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}