import type {
  Component, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentListResponse,
  TestResult, TestResultCreate, TestResultListParams, TestResultListResponse,
  Issue, IssueCreate, IssueUpdate, IssueListParams, IssueListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_components(params: ComponentListParams = {}): Promise<ComponentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/components?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_component(component_id: string): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_component(data: ComponentCreate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_component(component_id: string, data: ComponentUpdate): Promise<Component> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_component(component_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/components/${component_id}`, { method: 'DELETE' });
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

export async function get_test_result(test_result_id: string): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_test_result(data: TestResultCreate): Promise<TestResult> {
  const res = await fetch(`${BASE}/api/v1/test-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_test_result(test_result_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/test-results/${test_result_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_issues(params: IssueListParams = {}): Promise<IssueListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/issues?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_issue(issue_id: string): Promise<Issue> {
  const res = await fetch(`${BASE}/api/v1/issues/${issue_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_issue(data: IssueCreate): Promise<Issue> {
  const res = await fetch(`${BASE}/api/v1/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_issue(issue_id: string, data: IssueUpdate): Promise<Issue> {
  const res = await fetch(`${BASE}/api/v1/issues/${issue_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_issue(issue_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/issues/${issue_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}