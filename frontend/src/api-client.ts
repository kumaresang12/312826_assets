import type { SubsystemResponse, SubsystemCreate, SubsystemUpdate, SubsystemListParams, SubsystemListResponse, TestSuiteResponse, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestSuiteListResponse, BuildConfigResponse, BuildConfigCreate, BuildConfigUpdate, BuildConfigListParams, BuildConfigListResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_subsystems(params: SubsystemListParams = {}): Promise<SubsystemListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/subsystems?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_subsystem(data: SubsystemCreate): Promise<SubsystemResponse> {
  const res = await fetch(`${BASE}/api/v1/subsystems`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_subsystem(subsystem_id: string): Promise<SubsystemResponse> {
  const res = await fetch(`${BASE}/api/v1/subsystems/${subsystem_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_subsystem(subsystem_id: string, data: SubsystemUpdate): Promise<SubsystemResponse> {
  const res = await fetch(`${BASE}/api/v1/subsystems/${subsystem_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_subsystem(subsystem_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/subsystems/${subsystem_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_suites(params: TestSuiteListParams = {}): Promise<TestSuiteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_suite(data: TestSuiteCreate): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_suite(test_suite_id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_suite(test_suite_id: string, data: TestSuiteUpdate): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_suite(test_suite_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function run_test_suite(test_suite_id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${test_suite_id}/run`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_build_configs(params: BuildConfigListParams = {}): Promise<BuildConfigListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/build-configs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_build_config(data: BuildConfigCreate): Promise<BuildConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/build-configs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_build_config(build_config_id: string): Promise<BuildConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/build-configs/${build_config_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_build_config(build_config_id: string, data: BuildConfigUpdate): Promise<BuildConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/build-configs/${build_config_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_build_config(build_config_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/build-configs/${build_config_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}