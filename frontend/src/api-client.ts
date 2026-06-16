import type {
  PatientCreate, PatientUpdate, PatientResponse, PatientListParams, PatientListResponse,
  EligibilityRequest, EligibilityResponse,
  ClaimCreate, ClaimUpdate, ClaimResponse, ClaimDetailResponse, ClaimListParams, ClaimListResponse,
  ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse,
  PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListParams, PaymentListResponse,
  DenialCreate, DenialUpdate, DenialResponse, DenialListParams, DenialListResponse, AppealRequest,
  DashboardSummary, ClaimsByStatusItem, DenialTrendItem,
  AuditLogListParams, AuditLogListResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  return request('/api/v1/health');
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/api/v1/patients?${q}`);
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  return request('/api/v1/patients', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  return request(`/api/v1/patients/${patient_id}`);
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  return request(`/api/v1/patients/${patient_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_patient(patient_id: string): Promise<void> {
  return request(`/api/v1/patients/${patient_id}`, { method: 'DELETE' });
}
export async function verify_patient_eligibility(patient_id: string, data: EligibilityRequest): Promise<EligibilityResponse> {
  return request(`/api/v1/patients/${patient_id}/verify-eligibility`, { method: 'POST', body: JSON.stringify(data) });
}
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/api/v1/claims?${q}`);
}
export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  return request('/api/v1/claims', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_claim(claim_id: string): Promise<ClaimDetailResponse> {
  return request(`/api/v1/claims/${claim_id}`);
}
export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_claim(claim_id: string): Promise<void> {
  return request(`/api/v1/claims/${claim_id}`, { method: 'DELETE' });
}
export async function submit_claim(claim_id: string): Promise<ClaimResponse> {
  return request(`/api/v1/claims/${claim_id}/submit`, { method: 'POST' });
}
export async function list_claim_line_items(claim_id: string): Promise<ClaimLineItemResponse[]> {
  return request(`/api/v1/claims/${claim_id}/line-items`);
}
export async function add_claim_line_item(claim_id: string, data: ClaimLineItemCreate): Promise<ClaimLineItemResponse> {
  return request(`/api/v1/claims/${claim_id}/line-items`, { method: 'POST', body: JSON.stringify(data) });
}
export async function update_claim_line_item(claim_id: string, line_item_id: string, data: ClaimLineItemUpdate): Promise<ClaimLineItemResponse> {
  return request(`/api/v1/claims/${claim_id}/line-items/${line_item_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_claim_line_item(claim_id: string, line_item_id: string): Promise<void> {
  return request(`/api/v1/claims/${claim_id}/line-items/${line_item_id}`, { method: 'DELETE' });
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/api/v1/payments?${q}`);
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  return request('/api/v1/payments', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  return request(`/api/v1/payments/${payment_id}`);
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  return request(`/api/v1/payments/${payment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function reconcile_payment(payment_id: string): Promise<PaymentResponse> {
  return request(`/api/v1/payments/${payment_id}/reconcile`, { method: 'POST' });
}
export async function list_denials(params: DenialListParams = {}): Promise<DenialListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/api/v1/denials?${q}`);
}
export async function create_denial(data: DenialCreate): Promise<DenialResponse> {
  return request('/api/v1/denials', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_denial(denial_id: string): Promise<DenialResponse> {
  return request(`/api/v1/denials/${denial_id}`);
}
export async function update_denial(denial_id: string, data: DenialUpdate): Promise<DenialResponse> {
  return request(`/api/v1/denials/${denial_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function file_appeal(denial_id: string, data: AppealRequest): Promise<DenialResponse> {
  return request(`/api/v1/denials/${denial_id}/appeal`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_dashboard_summary(period: string = 'month'): Promise<DashboardSummary> {
  return request(`/api/v1/dashboard/summary?period=${period}`);
}
export async function get_claims_by_status(period: string = 'month'): Promise<ClaimsByStatusItem[]> {
  return request(`/api/v1/dashboard/claims-by-status?period=${period}`);
}
export async function get_denial_trends(period: string = 'month'): Promise<DenialTrendItem[]> {
  return request(`/api/v1/dashboard/denial-trends?period=${period}`);
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/api/v1/audit-logs?${q}`);
}