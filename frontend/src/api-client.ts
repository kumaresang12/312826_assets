import type {
  PatientCreate, PatientUpdate, PatientResponse, PatientListParams, PatientListResponse,
  DoctorCreate, DoctorUpdate, DoctorResponse, DoctorListParams, DoctorListResponse,
  AppointmentCreate, AppointmentUpdate, AppointmentResponse, AppointmentListParams, AppointmentListResponse,
  MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordResponse, MedicalRecordListParams, MedicalRecordListResponse,
  DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_doctors(params: DoctorListParams = {}): Promise<DoctorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/doctors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_doctor(data: DoctorCreate): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_doctor(doctor_id: string): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/doctors/${doctor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_doctor(doctor_id: string, data: DoctorUpdate): Promise<DoctorResponse> {
  const res = await fetch(`${API_BASE}/doctors/${doctor_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_doctor(doctor_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/doctors/${doctor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_medical_records(params: MedicalRecordListParams = {}): Promise<MedicalRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/medical-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medical_record(data: MedicalRecordCreate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medical_record(record_id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medical_record(record_id: string, data: MedicalRecordUpdate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medical_record(record_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/medical-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}