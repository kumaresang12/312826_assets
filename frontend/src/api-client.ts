import type {
  CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams, CustomerListResponse,
  LoanApplicationResponse, LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationListParams, LoanApplicationListResponse,
  ApproveRequest, RejectRequest, VerifyKycRequest,
  EMIPaymentResponse, EMIPaymentListParams, EMIPaymentListResponse, RecordPaymentRequest,
  GenerateEmiScheduleRequest, GenerateEmiScheduleResponse, DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
export async function list_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/customers?${q}`);
  return handleResponse(res);
}
export async function create_customer(data: CustomerCreateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`);
  return handleResponse(res);
}
export async function update_customer(customer_id: string, data: CustomerUpdateRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_customer(customer_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function verify_customer_kyc(customer_id: string, data: VerifyKycRequest): Promise<CustomerResponse> {
  const res = await fetch(`${API_BASE}/customers/${customer_id}/verify-kyc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function list_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/loan-applications?${q}`);
  return handleResponse(res);
}
export async function create_loan_application(data: LoanApplicationCreateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`);
  return handleResponse(res);
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdateRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_loan_application(application_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}`, { method: 'DELETE' });
  return handleResponse(res);
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/submit`, { method: 'POST' });
  return handleResponse(res);
}
export async function approve_loan_application(application_id: string, data: ApproveRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function reject_loan_application(application_id: string, data: RejectRequest): Promise<LoanApplicationResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function generate_emi_schedule(application_id: string, data: GenerateEmiScheduleRequest): Promise<GenerateEmiScheduleResponse> {
  const res = await fetch(`${API_BASE}/loan-applications/${application_id}/generate-emi-schedule`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function list_emi_payments(params: EMIPaymentListParams = {}): Promise<EMIPaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/emi-payments?${q}`);
  return handleResponse(res);
}
export async function get_emi_payment(payment_id: string): Promise<EMIPaymentResponse> {
  const res = await fetch(`${API_BASE}/emi-payments/${payment_id}`);
  return handleResponse(res);
}
export async function record_emi_payment(payment_id: string, data: RecordPaymentRequest): Promise<EMIPaymentResponse> {
  const res = await fetch(`${API_BASE}/emi-payments/${payment_id}/record-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  return handleResponse(res);
}