import type { MigrationResponse, MigrationCreate, MigrationUpdate, MigrationListParams, MigrationListResponse, MigrationStats, TestResultResponse, TestResultCreate, TestResultUpdate, TestResultListParams, TestResultListResponse, IncidentResponse, IncidentCreate, IncidentUpdate, IncidentListParams, IncidentListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_migration(migration_id: string): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_migration(migration_id: string, data: MigrationUpdate): Promise<MigrationResponse> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_migration(migration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/migrations/${migration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_migration_stats(): Promise<MigrationStats> {
  const res = await fetch(`${BASE}/api/v1/migrations/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_result(test_result_id: string): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_result(test_result_id: string, data: TestResultUpdate): Promise<TestResultResponse> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_result(test_result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_incidents(params: IncidentListParams = {}): Promise<IncidentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/incidents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_incident(data: IncidentCreate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_incident(incident_id: string): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_incident(incident_id: string, data: IncidentUpdate): Promise<IncidentResponse> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_incident(incident_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/incidents/${incident_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}