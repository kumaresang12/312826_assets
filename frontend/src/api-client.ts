import type {
  TestSuiteRequest,
  TestSuiteResponse,
  TestSuiteListParams,
  TestSuiteListResponse,
  TestExecutionRequest,
  TestExecutionResponse,
  TestExecutionListParams,
  TestExecutionListResponse,
  FrameworkConfigRequest,
  FrameworkConfigResponse,
  FrameworkConfigListParams,
  UpdateExecutionStatusRequest,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_suites(params: TestSuiteListParams = {}): Promise<TestSuiteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_suite(data: TestSuiteRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_suite(id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_suite(id: string, data: TestSuiteRequest): Promise<TestSuiteResponse> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_suite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/test-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_execution(data: TestExecutionRequest): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_test_execution(id: string): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_test_execution_status(id: string, data: UpdateExecutionStatusRequest): Promise<TestExecutionResponse> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_framework_configs(params: FrameworkConfigListParams = {}): Promise<FrameworkConfigResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/framework-configs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_framework_config(data: FrameworkConfigRequest): Promise<FrameworkConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/framework-configs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_framework_config(id: string): Promise<FrameworkConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/framework-configs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_framework_config(id: string, data: FrameworkConfigRequest): Promise<FrameworkConfigResponse> {
  const res = await fetch(`${BASE}/api/v1/framework-configs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_framework_config(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/framework-configs/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(params: { environment?: string; days?: number } = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}