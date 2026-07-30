import type { TestSuiteResponse, TestSuiteCreate, TestSuiteUpdate, TestSuiteListParams, TestSuiteListResponse, TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestCaseListResponse, ExecutionResponse, ExecutionCreate, ExecutionListParams, ExecutionListResponse, EnvironmentResponse, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams, EnvironmentListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_test_suites(params: TestSuiteListParams = {}): Promise<TestSuiteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/test-suites?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_suite(data: TestSuiteCreate): Promise<TestSuiteResponse> {
  const res = await fetch(`${API_BASE}/test-suites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_suite(id: string): Promise<TestSuiteResponse> {
  const res = await fetch(`${API_BASE}/test-suites/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_suite(id: string, data: TestSuiteUpdate): Promise<TestSuiteResponse> {
  const res = await fetch(`${API_BASE}/test-suites/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_suite(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/test-suites/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_test_cases(params: TestCaseListParams = {}): Promise<TestCaseListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/test-cases?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_test_case(data: TestCaseCreate): Promise<TestCaseResponse> {
  const res = await fetch(`${API_BASE}/test-cases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_test_case(id: string): Promise<TestCaseResponse> {
  const res = await fetch(`${API_BASE}/test-cases/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_test_case(id: string, data: TestCaseUpdate): Promise<TestCaseResponse> {
  const res = await fetch(`${API_BASE}/test-cases/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_test_case(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/test-cases/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_executions(params: ExecutionListParams = {}): Promise<ExecutionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/executions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_execution(data: ExecutionCreate): Promise<ExecutionResponse> {
  const res = await fetch(`${API_BASE}/executions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_execution(id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${API_BASE}/executions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function abort_execution(id: string): Promise<ExecutionResponse> {
  const res = await fetch(`${API_BASE}/executions/${id}/abort`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_environments(params: EnvironmentListParams = {}): Promise<EnvironmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/environments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_environment(data: EnvironmentCreate): Promise<EnvironmentResponse> {
  const res = await fetch(`${API_BASE}/environments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_environment(id: string): Promise<EnvironmentResponse> {
  const res = await fetch(`${API_BASE}/environments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_environment(id: string, data: EnvironmentUpdate): Promise<EnvironmentResponse> {
  const res = await fetch(`${API_BASE}/environments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_environment(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/environments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}