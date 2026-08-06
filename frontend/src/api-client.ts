import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse, AuditTrailResponse, ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectListResponse, PolicyRuleResponse, PolicyRuleCreate, PolicyRuleUpdate, PolicyRuleListParams, PolicyRuleListResponse, EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, EmployeeListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${API}/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_claim(claim_id: string, comments?: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ comments }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_claim(claim_id: string, rejection_reason: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rejection_reason }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reimburse_claim(claim_id: string, payment_method: string, payment_reference: string): Promise<ClaimResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/reimburse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payment_method, payment_reference }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim_audit_trail(claim_id: string): Promise<AuditTrailResponse> {
  const res = await fetch(`${API}/claims/${claim_id}/audit-trail`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_projects(params: ProjectListParams = {}): Promise<ProjectListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/projects?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_project(data: ProjectCreate): Promise<ProjectResponse> {
  const res = await fetch(`${API}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_project(project_id: string): Promise<ProjectResponse> {
  const res = await fetch(`${API}/projects/${project_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_project(project_id: string, data: ProjectUpdate): Promise<ProjectResponse> {
  const res = await fetch(`${API}/projects/${project_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_project(project_id: string): Promise<void> {
  const res = await fetch(`${API}/projects/${project_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_policy_rules(params: PolicyRuleListParams = {}): Promise<PolicyRuleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/policy-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_policy_rule(data: PolicyRuleCreate): Promise<PolicyRuleResponse> {
  const res = await fetch(`${API}/policy-rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_policy_rule(rule_id: string): Promise<PolicyRuleResponse> {
  const res = await fetch(`${API}/policy-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_policy_rule(rule_id: string, data: PolicyRuleUpdate): Promise<PolicyRuleResponse> {
  const res = await fetch(`${API}/policy-rules/${rule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_policy_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${API}/policy-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_employee(data: EmployeeCreate): Promise<EmployeeResponse> {
  const res = await fetch(`${API}/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(employee_id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${API}/employees/${employee_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_employee(employee_id: string, data: EmployeeUpdate): Promise<EmployeeResponse> {
  const res = await fetch(`${API}/employees/${employee_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_employee(employee_id: string): Promise<void> {
  const res = await fetch(`${API}/employees/${employee_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}