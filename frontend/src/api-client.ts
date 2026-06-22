import type { ProviderResponse, ProviderCreate, ProviderUpdate, ProviderListParams, ProviderListResponse, PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse, DashboardStats, TodaysAppointmentsResponse, RescheduleInput, CancelInput } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_providers(params: ProviderListParams = {}): Promise<ProviderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/providers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_provider(data: ProviderCreate): Promise<ProviderResponse> {
  const res = await fetch(`${API}/providers`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_provider(provider_id: string): Promise<ProviderResponse> {
  const res = await fetch(`${API}/providers/${provider_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_provider(provider_id: string, data: ProviderUpdate): Promise<ProviderResponse> {
  const res = await fetch(`${API}/providers/${provider_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_provider(provider_id: string): Promise<void> {
  const res = await fetch(`${API}/providers/${provider_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${API}/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function cancel_appointment(appointment_id: string, data: CancelInput): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reschedule_appointment(appointment_id: string, data: RescheduleInput): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}/reschedule`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: { start_date?: string; end_date?: string } = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_todays_appointments(): Promise<TodaysAppointmentsResponse> {
  const res = await fetch(`${API}/dashboard/todays-appointments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}