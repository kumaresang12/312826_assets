import type {
  DeploymentResponse,
  DeploymentCreateRequest,
  DeploymentUpdateRequest,
  DeploymentListParams,
  DeploymentListResponse,
  RollbackRequest,
  EnvironmentResponse,
  EnvironmentCreateRequest,
  EnvironmentUpdateRequest,
  EnvironmentListParams,
  EnvironmentListResponse,
  ValidationReportResponse,
  ValidationReportCreateRequest,
  ValidationReportUpdateRequest,
  ValidationReportListParams,
  ValidationReportListResponse,
  DashboardSummaryResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_deployments(params: DeploymentListParams = {}): Promise<DeploymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/deployments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_deployment(data: DeploymentCreateRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${API}/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_deployment(deployment_id: string): Promise<DeploymentResponse> {
  const res = await fetch(`${API}/deployments/${deployment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_deployment(deployment_id: string, data: DeploymentUpdateRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${API}/deployments/${deployment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_deployment(deployment_id: string): Promise<void> {
  const res = await fetch(`${API}/deployments/${deployment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function rollback_deployment(deployment_id: string, data: RollbackRequest): Promise<DeploymentResponse> {
  const res = await fetch(`${API}/deployments/${deployment_id}/rollback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_environments(params: EnvironmentListParams = {}): Promise<EnvironmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/environments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_environment(data: EnvironmentCreateRequest): Promise<EnvironmentResponse> {
  const res = await fetch(`${API}/environments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_environment(environment_id: string): Promise<EnvironmentResponse> {
  const res = await fetch(`${API}/environments/${environment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_environment(environment_id: string, data: EnvironmentUpdateRequest): Promise<EnvironmentResponse> {
  const res = await fetch(`${API}/environments/${environment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_environment(environment_id: string): Promise<void> {
  const res = await fetch(`${API}/environments/${environment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_validation_reports(params: ValidationReportListParams = {}): Promise<ValidationReportListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/validation-reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_validation_report(data: ValidationReportCreateRequest): Promise<ValidationReportResponse> {
  const res = await fetch(`${API}/validation-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_validation_report(report_id: string): Promise<ValidationReportResponse> {
  const res = await fetch(`${API}/validation-reports/${report_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_validation_report(report_id: string, data: ValidationReportUpdateRequest): Promise<ValidationReportResponse> {
  const res = await fetch(`${API}/validation-reports/${report_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_validation_report(report_id: string): Promise<void> {
  const res = await fetch(`${API}/validation-reports/${report_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(): Promise<DashboardSummaryResponse> {
  const res = await fetch(`${API}/dashboard/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}