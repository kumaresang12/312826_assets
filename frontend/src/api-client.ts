import type {
  EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, EmployeeListResponse,
  ProvisioningTaskResponse, ProvisioningTaskCreate, ProvisioningTaskUpdate, ProvisioningTaskListParams, ProvisioningTaskListResponse,
  ComplianceCheckResponse, ComplianceCheckCreate, ComplianceCheckUpdate, ComplianceCheckListParams, ComplianceCheckListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_employee(data: EmployeeCreate): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_employee(id: string, data: EmployeeUpdate): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_provisioning_tasks(params: ProvisioningTaskListParams = {}): Promise<ProvisioningTaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_provisioning_task(id: string): Promise<ProvisioningTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_provisioning_task(data: ProvisioningTaskCreate): Promise<ProvisioningTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_provisioning_task(id: string, data: ProvisioningTaskUpdate): Promise<ProvisioningTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_provisioning_task(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function retry_provisioning_task(id: string): Promise<ProvisioningTaskResponse> {
  const res = await fetch(`${BASE}/api/v1/provisioning-tasks/${id}/retry`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_compliance_checks(params: ComplianceCheckListParams = {}): Promise<ComplianceCheckListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/compliance-checks?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_compliance_check(id: string): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_compliance_check(data: ComplianceCheckCreate): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_compliance_check(id: string, data: ComplianceCheckUpdate): Promise<ComplianceCheckResponse> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_compliance_check(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/compliance-checks/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}