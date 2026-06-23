import type {
  PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse,
  DoctorResponse, DoctorCreate, DoctorUpdate, DoctorListParams, DoctorListResponse,
  AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, AppointmentListResponse,
  MedicalRecordResponse, MedicalRecordCreate, MedicalRecordUpdate, MedicalRecordListParams, MedicalRecordListResponse,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  const res = await fetch(`${API}/patients${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_doctors(params: DoctorListParams = {}): Promise<DoctorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  const res = await fetch(`${API}/doctors${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor(doctor_id: string): Promise<DoctorResponse> {
  const res = await fetch(`${API}/doctors/${doctor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_doctor(data: DoctorCreate): Promise<DoctorResponse> {
  const res = await fetch(`${API}/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_doctor(doctor_id: string, data: DoctorUpdate): Promise<DoctorResponse> {
  const res = await fetch(`${API}/doctors/${doctor_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_doctor(doctor_id: string): Promise<void> {
  const res = await fetch(`${API}/doctors/${doctor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  const res = await fetch(`${API}/appointments${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(appointment_id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(appointment_id: string, data: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${API}/appointments/${appointment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(appointment_id: string): Promise<void> {
  const res = await fetch(`${API}/appointments/${appointment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_medical_records(params: MedicalRecordListParams = {}): Promise<MedicalRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.set(k, String(v));
  });
  const qs = q.toString();
  const res = await fetch(`${API}/medical-records${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medical_record(record_id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API}/medical-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_medical_record(data: MedicalRecordCreate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API}/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medical_record(record_id: string, data: MedicalRecordUpdate): Promise<MedicalRecordResponse> {
  const res = await fetch(`${API}/medical-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_medical_record(record_id: string): Promise<void> {
  const res = await fetch(`${API}/medical-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}