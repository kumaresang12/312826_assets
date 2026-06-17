import type {
  ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams,
  PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams,
  AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams,
  SettlementResponse, SettlementCreate, SettlementUpdate, SettlementListParams,
  DocumentResponse, DocumentCreate, DocumentListParams,
  UserResponse, UserCreate, UserUpdate, UserListParams,
  DashboardStats, PaginatedResponse, ClaimStatus, PaymentMethod
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

function buildQuery<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return q.toString();
}

export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  return request('/api/v1/dashboard/stats');
}

export async function list_claims(params: ClaimListParams = {}): Promise<PaginatedResponse<ClaimResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/claims${q ? `?${q}` : ''}`);
}

export async function get_claim(claim_id: string): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}`);
}

export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  return request('/api/v1/claims', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_claim(claim_id: string): Promise<void> {
  return request(`/api/v1/claims/${claim_id}`, { method: 'DELETE' });
}

export async function assign_claim(claim_id: string, assigned_to_id: string): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}/assign`, { method: 'POST', body: JSON.stringify({ assigned_to_id }) });
}

export async function update_claim_status(claim_id: string, status: ClaimStatus, notes?: string): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}/status`, { method: 'PATCH', body: JSON.stringify({ status, notes }) });
}

export async function list_policyholders(params: PolicyholderListParams = {}): Promise<PaginatedResponse<PolicyholderResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/policyholders${q ? `?${q}` : ''}`);
}

export async function get_policyholder(policyholder_id: string): Promise<PolicyholderResponse> {
  return request(`/api/v1/policyholders/${policyholder_id}`);
}

export async function create_policyholder(data: PolicyholderCreate): Promise<PolicyholderResponse> {
  return request('/api/v1/policyholders', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_policyholder(policyholder_id: string, data: PolicyholderUpdate): Promise<PolicyholderResponse> {
  return request(`/api/v1/policyholders/${policyholder_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_policyholder(policyholder_id: string): Promise<void> {
  return request(`/api/v1/policyholders/${policyholder_id}`, { method: 'DELETE' });
}

export async function list_assessments(params: AssessmentListParams = {}): Promise<PaginatedResponse<AssessmentResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/assessments${q ? `?${q}` : ''}`);
}

export async function get_assessment(assessment_id: string): Promise<AssessmentResponse> {
  return request(`/api/v1/assessments/${assessment_id}`);
}

export async function create_assessment(data: AssessmentCreate): Promise<AssessmentResponse> {
  return request('/api/v1/assessments', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_assessment(assessment_id: string, data: AssessmentUpdate): Promise<AssessmentResponse> {
  return request(`/api/v1/assessments/${assessment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_assessment(assessment_id: string): Promise<void> {
  return request(`/api/v1/assessments/${assessment_id}`, { method: 'DELETE' });
}

export async function approve_assessment(assessment_id: string, approval_notes?: string): Promise<AssessmentResponse> {
  return request(`/api/v1/assessments/${assessment_id}/approve`, { method: 'POST', body: JSON.stringify({ approval_notes }) });
}

export async function reject_assessment(assessment_id: string, rejection_reason: string): Promise<AssessmentResponse> {
  return request(`/api/v1/assessments/${assessment_id}/reject`, { method: 'POST', body: JSON.stringify({ rejection_reason }) });
}

export async function list_settlements(params: SettlementListParams = {}): Promise<PaginatedResponse<SettlementResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/settlements${q ? `?${q}` : ''}`);
}

export async function get_settlement(settlement_id: string): Promise<SettlementResponse> {
  return request(`/api/v1/settlements/${settlement_id}`);
}

export async function create_settlement(data: SettlementCreate): Promise<SettlementResponse> {
  return request('/api/v1/settlements', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_settlement(settlement_id: string, data: SettlementUpdate): Promise<SettlementResponse> {
  return request(`/api/v1/settlements/${settlement_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_settlement(settlement_id: string): Promise<void> {
  return request(`/api/v1/settlements/${settlement_id}`, { method: 'DELETE' });
}

export async function approve_settlement(settlement_id: string, approval_notes?: string): Promise<SettlementResponse> {
  return request(`/api/v1/settlements/${settlement_id}/approve`, { method: 'POST', body: JSON.stringify({ approval_notes }) });
}

export async function process_settlement_payment(settlement_id: string, payment_method: PaymentMethod, payment_reference?: string): Promise<SettlementResponse> {
  return request(`/api/v1/settlements/${settlement_id}/process-payment`, { method: 'POST', body: JSON.stringify({ payment_method, payment_reference }) });
}

export async function list_documents(params: DocumentListParams = {}): Promise<PaginatedResponse<DocumentResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/documents${q ? `?${q}` : ''}`);
}

export async function get_document(document_id: string): Promise<DocumentResponse> {
  return request(`/api/v1/documents/${document_id}`);
}

export async function create_document(data: DocumentCreate): Promise<DocumentResponse> {
  return request('/api/v1/documents', { method: 'POST', body: JSON.stringify(data) });
}

export async function delete_document(document_id: string): Promise<void> {
  return request(`/api/v1/documents/${document_id}`, { method: 'DELETE' });
}

export async function list_users(params: UserListParams = {}): Promise<PaginatedResponse<UserResponse>> {
  const q = buildQuery(params);
  return request(`/api/v1/users${q ? `?${q}` : ''}`);
}

export async function get_user(user_id: string): Promise<UserResponse> {
  return request(`/api/v1/users/${user_id}`);
}

export async function create_user(data: UserCreate): Promise<UserResponse> {
  return request('/api/v1/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  return request(`/api/v1/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_user(user_id: string): Promise<void> {
  return request(`/api/v1/users/${user_id}`, { method: 'DELETE' });
}