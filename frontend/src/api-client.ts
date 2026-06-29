import type {
  PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse,
  AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse,
  InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceListResponse,
  PaymentCreate, DashboardStats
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

export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function record_payment(invoice_id: string, data: PaymentCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}