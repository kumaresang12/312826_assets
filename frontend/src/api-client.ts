import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorListResponse, DoctorAvailabilityResponse, AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse, InvoiceResponse, InvoiceCreate, InvoiceUpdate, InvoiceListParams, InvoiceListResponse, PaymentCreate, PaymentResponse, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = BASE;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_doctors(params: DoctorListParams = {}): Promise<DoctorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/doctors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_doctor(doctor_id: string): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/doctors/${doctor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_doctor(data: DoctorCreate): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_doctor(doctor_id: string, data: DoctorUpdate): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/api/v1/doctors/${doctor_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_doctor(doctor_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/doctors/${doctor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_doctor_availability(doctor_id: string, date: string): Promise<DoctorAvailabilityResponse> {
  const res = await fetch(`${API_BASE}/api/v1/doctors/${doctor_id}/availability?date=${date}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/appointments/${appointment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_in_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/appointments/${appointment_id}/check-in`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_no_show(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/appointments/${appointment_id}/no-show`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoices(params: InvoiceListParams = {}): Promise<InvoiceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/api/v1/invoices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_invoice(invoice_id: string): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/api/v1/invoices/${invoice_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_invoice(data: InvoiceCreate): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/api/v1/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_invoice(invoice_id: string, data: InvoiceUpdate): Promise<InvoiceResponse> {
  const res = await fetch(`${API_BASE}/api/v1/invoices/${invoice_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_invoice(invoice_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/invoices/${invoice_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function create_payment(invoice_id: string, data: PaymentCreate): Promise<PaymentResponse> {
  const res = await fetch(`${API_BASE}/api/v1/invoices/${invoice_id}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}