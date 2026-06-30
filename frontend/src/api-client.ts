import type {
  UtilityResponse, UtilityCreate, UtilityUpdate, UtilityListParams, UtilityListResponse,
  MigrationJobResponse, MigrationJobCreate, MigrationJobUpdate, MigrationJobListParams, MigrationJobListResponse,
  TestResultResponse, TestResultCreate, TestResultListParams, TestResultListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_utilities(params: UtilityListParams = {}): Promise<UtilityListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/utilities?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_utility(data: UtilityCreate): Promise<UtilityResponse> {
  const res = await fetch(`${BASE}/api/v1/utilities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_utility(utility_id: string): Promise<UtilityResponse> {
  const res = await fetch(`${BASE}/api/v1/utilities/${utility_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_utility(utility_id: string, data: UtilityUpdate): Promise<UtilityResponse> {
  const res = await fetch(`${BASE}/api/v1/utilities/${utility_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_utility(utility_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/utilities/${utility_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_migration_jobs(params: MigrationJobListParams = {}): Promise<MigrationJobListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/migration-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_migration_job(data: MigrationJobCreate): Promise<MigrationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_migration_job(job_id: string): Promise<MigrationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-jobs/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_migration_job(job_id: string, data: MigrationJobUpdate): Promise<MigrationJobResponse> {
  const res = await fetch(`${BASE}/api/v1/migration-jobs/${job_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_migration_job(job_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migration-jobs/${job_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_test_results(params: TestResultListParams = {}): Promise<TestResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_result(data: TestResultCreate): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_result(result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_result(result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}