import type { PatientRequest, PatientUpdateRequest, PatientResponse, PatientListParams, PatientListResponse, AppointmentRequest, AppointmentUpdateRequest, AppointmentResponse, AppointmentListParams, AppointmentListResponse, DoctorResponse, AdmissionRequest, AdmissionUpdateRequest, AdmissionResponse, AdmissionListParams, AdmissionListResponse, BedResponse, PrescriptionRequest, PrescriptionUpdateRequest, PrescriptionResponse, PrescriptionListParams, PrescriptionListResponse } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(id: string, data: PatientUpdateRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(id: string, data: AppointmentUpdateRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctors(params: { specialization?: string; available?: boolean } = {}): Promise<DoctorResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admissions(params: AdmissionListParams = {}): Promise<AdmissionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admissions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_admission(data: AdmissionRequest): Promise<AdmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/admissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admission(id: string): Promise<AdmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/admissions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_admission(id: string, data: AdmissionUpdateRequest): Promise<AdmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/admissions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_beds(params: { ward?: string; status?: string } = {}): Promise<BedResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/beds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_prescriptions(params: PrescriptionListParams = {}): Promise<PrescriptionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/prescriptions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_prescription(data: PrescriptionRequest): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_prescription(id: string): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_prescription(id: string, data: PrescriptionUpdateRequest): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}