import type {
  PatientCreate, PatientUpdate, PatientResponse, PatientListParams, PatientListResponse,
  EligibilityResponse,
  InsurancePayerCreate, InsurancePayerUpdate, InsurancePayerResponse, InsurancePayerListParams, InsurancePayerListResponse,
  ClaimCreate, ClaimUpdate, ClaimResponse, ClaimDetailResponse, ClaimListParams, ClaimListResponse, ClaimSubmissionResponse,
  ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse, ClaimLineItemListResponse,
  PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListParams, PaymentListResponse,
  DashboardStatsResponse, DashboardStatsParams, StatusBreakdownResponse, RecentClaimsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_patient_eligibility(patient_id: string): Promise<EligibilityResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}/eligibility`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_insurance_payers(params: InsurancePayerListParams = {}): Promise<InsurancePayerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/insurance-payers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_insurance_payer(data: InsurancePayerCreate): Promise<InsurancePayerResponse> {
  const res = await fetch(`${API_BASE}/insurance-payers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_insurance_payer(payer_id: string): Promise<InsurancePayerResponse> {
  const res = await fetch(`${API_BASE}/insurance-payers/${payer_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_insurance_payer(payer_id: string, data: InsurancePayerUpdate): Promise<InsurancePayerResponse> {
  const res = await fetch(`${API_BASE}/insurance-payers/${payer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_insurance_payer(payer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/insurance-payers/${payer_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_claims(params: ClaimListParams = {}): Promise<ClaimListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/claims?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim(data: ClaimCreate): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claim(claim_id: string): Promise<ClaimDetailResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim(claim_id: string, data: ClaimUpdate): Promise<ClaimResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim(claim_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_claim(claim_id: string): Promise<ClaimSubmissionResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_claim_line_items(claim_id: string): Promise<ClaimLineItemListResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/line-items`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_claim_line_item(claim_id: string, data: ClaimLineItemCreate): Promise<ClaimLineItemResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/line-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_claim_line_item(claim_id: string, line_item_id: string, data: ClaimLineItemUpdate): Promise<ClaimLineItemResponse> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/line-items/${line_item_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_claim_line_item(claim_id: string, line_item_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/claims/${claim_id}/line-items/${line_item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_payment(payment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/payments/${payment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStatsResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_claims_by_status(params: DashboardStatsParams = {}): Promise<StatusBreakdownResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/dashboard/claims-by-status?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_claims(limit: number = 5): Promise<RecentClaimsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/recent-claims?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}