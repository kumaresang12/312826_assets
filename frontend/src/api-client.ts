import type {
  CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerListResponse,
  LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanApplicationListResponse,
  LoanApprovalRequest, LoanRejectionRequest,
  EMIPaymentResponse, EMIPaymentCreate, EMIPaymentUpdate, EMIPaymentListParams, EMIPaymentListResponse,
  RecordPaymentRequest, DashboardSummary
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
export async function get_health(): Promise<{ status: string }> {
  return request('/api/v1/health');
}
export async function get_customers(params: CustomerListParams = {}): Promise<CustomerListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`/api/v1/customers${qs ? '?' + qs : ''}`);
}
export async function create_customer(data: CustomerCreate): Promise<CustomerResponse> {
  return request('/api/v1/customers', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_customer(customer_id: string): Promise<CustomerResponse> {
  return request(`/api/v1/customers/${customer_id}`);
}
export async function update_customer(customer_id: string, data: CustomerUpdate): Promise<CustomerResponse> {
  return request(`/api/v1/customers/${customer_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_customer(customer_id: string): Promise<void> {
  return request(`/api/v1/customers/${customer_id}`, { method: 'DELETE' });
}
export async function get_loan_applications(params: LoanApplicationListParams = {}): Promise<LoanApplicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`/api/v1/loan-applications${qs ? '?' + qs : ''}`);
}
export async function create_loan_application(data: LoanApplicationCreate): Promise<LoanApplicationResponse> {
  return request('/api/v1/loan-applications', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  return request(`/api/v1/loan-applications/${application_id}`);
}
export async function update_loan_application(application_id: string, data: LoanApplicationUpdate): Promise<LoanApplicationResponse> {
  return request(`/api/v1/loan-applications/${application_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function delete_loan_application(application_id: string): Promise<void> {
  return request(`/api/v1/loan-applications/${application_id}`, { method: 'DELETE' });
}
export async function submit_loan_application(application_id: string): Promise<LoanApplicationResponse> {
  return request(`/api/v1/loan-applications/${application_id}/submit`, { method: 'POST' });
}
export async function approve_loan_application(application_id: string, data: LoanApprovalRequest): Promise<LoanApplicationResponse> {
  return request(`/api/v1/loan-applications/${application_id}/approve`, { method: 'POST', body: JSON.stringify(data) });
}
export async function reject_loan_application(application_id: string, data: LoanRejectionRequest): Promise<LoanApplicationResponse> {
  return request(`/api/v1/loan-applications/${application_id}/reject`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_emi_payments(params: EMIPaymentListParams = {}): Promise<EMIPaymentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  return request(`/api/v1/emi-payments${qs ? '?' + qs : ''}`);
}
export async function create_emi_payment(data: EMIPaymentCreate): Promise<EMIPaymentResponse> {
  return request('/api/v1/emi-payments', { method: 'POST', body: JSON.stringify(data) });
}
export async function get_emi_payment(payment_id: string): Promise<EMIPaymentResponse> {
  return request(`/api/v1/emi-payments/${payment_id}`);
}
export async function update_emi_payment(payment_id: string, data: EMIPaymentUpdate): Promise<EMIPaymentResponse> {
  return request(`/api/v1/emi-payments/${payment_id}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function record_emi_payment(payment_id: string, data: RecordPaymentRequest): Promise<EMIPaymentResponse> {
  return request(`/api/v1/emi-payments/${payment_id}/record-payment`, { method: 'POST', body: JSON.stringify(data) });
}
export async function get_dashboard_summary(): Promise<DashboardSummary> {
  return request('/api/v1/dashboard/summary');
}