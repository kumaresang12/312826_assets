import type { 
  PatientListParams, PatientListResponse, PatientRequest, PatientResponse,
  AppointmentListParams, AppointmentListResponse, AppointmentRequest, AppointmentResponse,
  MedicalRecordListParams, MedicalRecordListResponse, MedicalRecordRequest, MedicalRecordResponse,
  ProviderListParams, ProviderListResponse, ProviderResponse,
  HealthResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthResponse> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(id: string, data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(id: string, data: AppointmentRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_medical_records(params: MedicalRecordListParams = {}): Promise<MedicalRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/medical-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_medical_record(data: MedicalRecordRequest): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medical_record(id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medical_record(id: string, data: MedicalRecordRequest): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_providers(params: ProviderListParams = {}): Promise<ProviderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/providers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_provider(id: string): Promise<ProviderResponse> {
  const res = await fetch(`${BASE}/api/v1/providers/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}