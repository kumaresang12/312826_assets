import type {
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams,
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams,
  AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams,
  DocumentResponse, DocumentCreate, DocumentListParams,
  SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams,
  UserResponse, UserCreate, UserUpdate, UserListParams,
  DashboardStats, ListResponse, ClaimStatus, Decision
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_policyholders(params: PolicyholderListParams = {}): Promise<ListResponse<PolicyholderResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/policyholders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_policyholder(id: string): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_policyholder(data: PolicyholderCreate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_policyholder(id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_policyholder(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_claims(params: ClaimListParams = {}): Promise<ListResponse<ClaimResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_claim(id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim(id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_claim(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function assign_claim(id: string, assigned_to_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigned_to_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_claim_status(id: string, status: ClaimStatus, notes?: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_assessments(params: AssessmentListParams = {}): Promise<ListResponse<AssessmentResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assessment(id: string): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assessment(data: AssessmentCreate): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_assessment(id: string, data: AssessmentUpdate): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_assessment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/assessments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_assessment(id: string, decision: Decision, approved_amount?: number, notes?: string): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, approved_amount, notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_documents(params: DocumentListParams = {}): Promise<ListResponse<DocumentResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function upload_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_settlements(params: SettlementListParams = {}): Promise<ListResponse<SettlementResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/settlements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settlement(id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_settlement(data: SettlementCreate): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settlement(id: string, data: SettlementUpdate): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_settlement(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function approve_settlement(id: string, decision: Decision, notes?: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function process_settlement_payment(id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${id}/process-payment`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_users(params: UserListParams = {}): Promise<ListResponse<UserResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}