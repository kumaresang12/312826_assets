import type {
  PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse,
  ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams, ProviderListResponse,
  AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse, AppointmentStatusUpdate,
  MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, MedicalRecordListResponse,
  InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceListResponse, PaymentCreate,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleResponse(res);
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`);
  return handleResponse(res);
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`);
  return handleResponse(res);
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_providers(params: ProviderListParams = {}): Promise<ProviderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/providers?${q}`);
  return handleResponse(res);
}
export async function get_provider(provider_id: string): Promise<ProviderResponse> {
  const res = await fetch(`${API_BASE}/providers/${provider_id}`);
  return handleResponse(res);
}
export async function create_provider(data: ProviderCreate): Promise<ProviderResponse> {
  const res = await fetch(`${API_BASE}/providers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_provider(provider_id: string, data: ProviderUpdate): Promise<ProviderResponse> {
  const res = await fetch(`${API_BASE}/providers/${provider_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_provider(provider_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/providers/${provider_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/appointments?${q}`);
  return handleResponse(res);
}
export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`);
  return handleResponse(res);
}
export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_appointment_status(appointment_id: string, data: AppointmentStatusUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function list_medical_records(params: MedicalRecordListParams = {}): Promise<MedicalRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/medical-records?${q}`);
  return handleResponse(res);
}
export async function get_medical_record(record_id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`);
  return handleResponse(res);
}
export async function create_medical_record(data: MedicalRecordCreate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_medical_record(record_id: string, data: MedicalRecordUpdate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_medical_record(record_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/invoices?${q}`);
  return handleResponse(res);
}
export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/invoices/${invoice_id}`);
  return handleResponse(res);
}
export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/invoices/${invoice_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function record_payment(invoice_id: string, data: PaymentCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/invoices/${invoice_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return handleResponse(res);
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  return handleResponse(res);
}