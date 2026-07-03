export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

import type { 
  Student, StudentCreate, StudentUpdate, StudentsListParams, ListResponse,
  Document, DocumentCreate, DocumentUpdate, DocumentsListParams,
  HousingApplication, HousingApplicationCreate, HousingApplicationUpdate, HousingApplicationsListParams,
  Appointment, AppointmentCreate, AppointmentUpdate, AppointmentsListParams,
  Advisor, AdvisorsListParams, AdviseesListParams,
  Payment, PaymentCreate, PaymentsListParams,
  DashboardStats, StudentProgress
} from './types';

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentsListParams = {}): Promise<ListResponse<Student>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: StudentUpdate): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_progress(id: string): Promise<StudentProgress> {
  const res = await fetch(`${BASE}/api/v1/students/${id}/progress`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_documents(params: DocumentsListParams = {}): Promise<ListResponse<Document>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_document(data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_document(id: string): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_document(id: string, data: DocumentUpdate): Promise<Document> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_document(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/documents/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_housing_applications(params: HousingApplicationsListParams = {}): Promise<ListResponse<HousingApplication>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/housing/applications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_housing_application(data: HousingApplicationCreate): Promise<HousingApplication> {
  const res = await fetch(`${BASE}/api/v1/housing/applications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_housing_application(id: string): Promise<HousingApplication> {
  const res = await fetch(`${BASE}/api/v1/housing/applications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_housing_application(id: string, data: HousingApplicationUpdate): Promise<HousingApplication> {
  const res = await fetch(`${BASE}/api/v1/housing/applications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointments(params: AppointmentsListParams = {}): Promise<ListResponse<Appointment>> {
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
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(id: string, data: AppointmentUpdate): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_advisors(params: AdvisorsListParams = {}): Promise<ListResponse<Advisor>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/advisors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_advisor(id: string): Promise<Advisor> {
  const res = await fetch(`${BASE}/api/v1/advisors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_advisor_advisees(id: string, params: AdviseesListParams = {}): Promise<ListResponse<Student>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/advisors/${id}/advisees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_payments(params: PaymentsListParams = {}): Promise<ListResponse<Payment>> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/payments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_payment(data: PaymentCreate): Promise<Payment> {
  const res = await fetch(`${BASE}/api/v1/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}