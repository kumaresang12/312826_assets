import type { TestSuite, TestSuiteCreate, TestSuiteUpdate, TestSuiteListResponse, TestSuiteListParams, TestCase, TestCaseCreate, TestCaseUpdate, TestCaseListResponse, TestCaseListParams, TestExecution, TestExecutionCreate, TestExecutionListResponse, TestExecutionListParams, DashboardSummary } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function get_test_suite(id: string): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_suite(data: TestSuiteCreate): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_suite(id: string, data: TestSuiteUpdate): Promise<TestSuite> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_suite(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-suites/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(id: string): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(id: string, data: TestCaseUpdate): Promise<TestCase> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-cases/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_executions(params: TestExecutionListParams = {}): Promise<TestExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/test-executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_execution(id: string): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_execution(data: TestExecutionCreate): Promise<TestExecution> {
  const res = await fetch(`${BASE}/api/v1/test-executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_execution(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-executions/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}