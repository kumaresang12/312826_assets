import type {
  ModuleResponse, ModuleCreate, ModuleUpdate, ModuleListParams, ModuleListResponse,
  QualityMetricResponse, QualityMetricCreate, QualityMetricListParams, QualityMetricListResponse,
  IssueResponse, IssueCreate, IssueUpdate, IssueListParams, IssueListResponse,
  DashboardSummary
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_modules(params: ModuleListParams = {}): Promise<ModuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/modules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_module(module_id: string): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_module(data: ModuleCreate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_module(module_id: string, data: ModuleUpdate): Promise<ModuleResponse> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_module(module_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/modules/${module_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_quality_metrics(params: QualityMetricListParams = {}): Promise<QualityMetricListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/quality-metrics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_quality_metric(metric_id: string): Promise<QualityMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${metric_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_quality_metric(data: QualityMetricCreate): Promise<QualityMetricResponse> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_quality_metric(metric_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/quality-metrics/${metric_id}`, { method: 'DELETE' });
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
export async function get_issue(issue_id: string): Promise<IssueResponse> {
  const res = await fetch(`${BASE}/api/v1/issues/${issue_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_issue(data: IssueCreate): Promise<IssueResponse> {
  const res = await fetch(`${BASE}/api/v1/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_issue(issue_id: string, data: IssueUpdate): Promise<IssueResponse> {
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
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}