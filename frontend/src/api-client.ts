import type {
  BorrowerResponse, BorrowerCreate, BorrowerUpdate, BorrowerListParams, BorrowerListResponse,
  LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse,
  ApproveApplicationInput, RejectApplicationInput,
  PaymentResponse, PaymentCreate, PaymentUpdate, PaymentListParams, PaymentListResponse,
  DashboardStats, RecentApplicationsResponse, UpcomingPaymentsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_borrowers(params: BorrowerListParams = {}): Promise<BorrowerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/borrowers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_borrower(data: BorrowerCreate): Promise<BorrowerResponse> {
  const res = await fetch(`${API}/borrowers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_borrower(borrower_id: string): Promise<BorrowerResponse> {
  const res = await fetch(`${API}/borrowers/${borrower_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_borrower(borrower_id: string, data: BorrowerUpdate): Promise<BorrowerResponse> {
  const res = await fetch(`${API}/borrowers/${borrower_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_borrower(borrower_id: string): Promise<void> {
  const res = await fetch(`${API}/borrowers/${borrower_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/loan-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications/${application_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${API}/loan-applications/${application_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications/${application_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_loan_application(application_id: string, data: ApproveApplicationInput): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_loan_application(application_id: string, data: RejectApplicationInput): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API}/loan-applications/${application_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_payments(params: PaymentListParams = {}): Promise<PaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_payment(data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_payment(payment_id: string, data: PaymentUpdate): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_payment(payment_id: string): Promise<void> {
  const res = await fetch(`${API}/payments/${payment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function process_payment(payment_id: string): Promise<PaymentResponse> {
  const res = await fetch(`${API}/payments/${payment_id}/process`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_applications(limit?: number): Promise<RecentApplicationsResponse> {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  const res = await fetch(`${API}/dashboard/recent-applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_upcoming_payments(limit?: number): Promise<UpcomingPaymentsResponse> {
  const q = new URLSearchParams();
  if (limit) q.set('limit', String(limit));
  const res = await fetch(`${API}/dashboard/upcoming-payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}