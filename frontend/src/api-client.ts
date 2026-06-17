import type {
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimListResponse,
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderListResponse,
  AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams, AssessmentListResponse,
  SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams, SettlementListResponse,
  DocumentResponse, DocumentCreate, DocumentListParams, DocumentListResponse,
  UserResponse, UserCreate, UserUpdate, UserListParams, UserListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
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
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`);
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
export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_claim(claim_id: string, assigned_to_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigned_to_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_claim(claim_id: string): Promise<ClaimResponse> {
  const res = await fetch(`${BASE}/api/v1/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_policyholders(params: PolicyholderListParams = {}): Promise<PolicyholderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/policyholders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_policyholder(policyholder_id: string): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`);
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
export async function update_policyholder(policyholder_id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_policyholder(policyholder_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/policyholders/${policyholder_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_assessments(params: AssessmentListParams = {}): Promise<AssessmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_assessment(assessment_id: string): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}`);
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
export async function update_assessment(assessment_id: string, data: AssessmentUpdate): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_assessment(assessment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_assessment(assessment_id: string, approval_notes?: string): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approval_notes })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function deny_assessment(assessment_id: string, denial_reason: string): Promise<AssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}/deny`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ denial_reason })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_settlements(params: SettlementListParams = {}): Promise<SettlementListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/settlements?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_settlement(settlement_id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${settlement_id}`);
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
export async function update_settlement(settlement_id: string, data: SettlementUpdate): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${settlement_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_settlement(settlement_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/settlements/${settlement_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_settlement(settlement_id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${settlement_id}/approve`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function process_settlement_payment(settlement_id: string): Promise<SettlementResponse> {
  const res = await fetch(`${BASE}/api/v1/settlements/${settlement_id}/process-payment`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_documents(params: DocumentListParams = {}): Promise<DocumentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_document(document_id: string): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_document(document_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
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
export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}