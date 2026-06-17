import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams, ProviderListResponse, AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse, MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, MedicalRecordListResponse, DashboardStats, TodaysAppointmentsResponse, AppointmentStatus } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function health_check(): Promise<{ status: string }> {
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
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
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
export async function list_providers(params: ProviderListParams = {}): Promise<ProviderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/providers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_provider(data: ProviderCreate): Promise<ProviderResponse> {
  const res = await fetch(`${BASE}/api/v1/providers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_provider(provider_id: string): Promise<ProviderResponse> {
  const res = await fetch(`${BASE}/api/v1/providers/${provider_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_provider(provider_id: string, data: ProviderUpdate): Promise<ProviderResponse> {
  const res = await fetch(`${BASE}/api/v1/providers/${provider_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_provider(provider_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/providers/${provider_id}`, { method: 'DELETE' });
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
export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}`);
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
export async function update_appointment_status(appointment_id: string, status: AppointmentStatus): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${appointment_id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_medical_records(params: MedicalRecordListParams = {}): Promise<MedicalRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medical-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medical_record(data: MedicalRecordCreate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medical_record(record_id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medical_record(record_id: string, data: MedicalRecordUpdate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medical_record(record_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_todays_appointments(limit: number = 10): Promise<TodaysAppointmentsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/todays-appointments?limit=${limit}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}