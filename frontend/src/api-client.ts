import type { 
  PackageRequest, PackageResponse, PackageListParams, PackageListResponse,
  TestFileRequest, TestFileResponse, TestFileListParams, TestFileListResponse,
  MigrationResponse, MigrationListParams, MigrationListResponse,
  DashboardStats, HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_packages(params: PackageListParams = {}): Promise<PackageListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/packages?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_package(data: PackageRequest): Promise<PackageResponse> {
  const res = await fetch(`${BASE}/api/v1/packages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_package(id: string): Promise<PackageResponse> {
  const res = await fetch(`${BASE}/api/v1/packages/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_package(id: string, data: PackageRequest): Promise<PackageResponse> {
  const res = await fetch(`${BASE}/api/v1/packages/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_package(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/packages/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function start_migration(package_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/packages/${package_id}/migration`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_files(params: TestFileListParams = {}): Promise<TestFileListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-files?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_file(id: string): Promise<TestFileResponse> {
  const res = await fetch(`${BASE}/api/v1/test-files/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_file(id: string, data: TestFileRequest): Promise<TestFileResponse> {
  const res = await fetch(`${BASE}/api/v1/test-files/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migrations(params: MigrationListParams = {}): Promise<MigrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration(id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}