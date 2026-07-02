import type { Patient, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, Appointment, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse, Invoice, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceListResponse, Payment, PaymentCreate, DashboardStats, TodayAppointmentsResponse, RecentPatientsResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
export async function create_patient(data: PatientCreate): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<Patient> {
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
export async function create_appointment(data: AppointmentCreate): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointment(appointment_id: string): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<Appointment> {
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
export async function update_appointment_status(appointment_id: string, status: string): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function create_invoice(data: InvoiceCreate): Promise<Invoice> {
  const res = await fetch(`${BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoice(invoice_id: string): Promise<Invoice> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<Invoice> {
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
export async function record_payment(invoice_id: string, data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/invoices/${invoice_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_today_appointments(limit: number = 10): Promise<TodayAppointmentsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/today-appointments?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_recent_patients(limit: number = 5): Promise<RecentPatientsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/recent-patients?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}