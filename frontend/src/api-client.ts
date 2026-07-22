import type {
  PatientCreateRequest,
  PatientUpdateRequest,
  PatientResponse,
  PatientListParams,
  PatientListResponse,
  AppointmentCreateRequest,
  AppointmentUpdateRequest,
  AppointmentResponse,
  AppointmentListParams,
  AppointmentListResponse,
  ClinicianCreateRequest,
  ClinicianUpdateRequest,
  ClinicianResponse,
  ClinicianListParams,
  ClinicianListResponse,
  MedicalRecordCreateRequest,
  MedicalRecordUpdateRequest,
  MedicalRecordResponse,
  MedicalRecordListParams,
  MedicalRecordListResponse,
  DashboardStatsResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function get_health(): Promise<{ status: string }> {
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

export async function create_patient(data: PatientCreateRequest): Promise<PatientResponse> {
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

export async function delete_patient(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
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

export async function create_appointment(data: AppointmentCreateRequest): Promise<AppointmentResponse> {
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

export async function delete_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_clinicians(params: ClinicianListParams = {}): Promise<ClinicianListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clinicians?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_clinician(data: ClinicianCreateRequest): Promise<ClinicianResponse> {
  const res = await fetch(`${BASE}/api/v1/clinicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clinician(id: string): Promise<ClinicianResponse> {
  const res = await fetch(`${BASE}/api/v1/clinicians/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_clinician(id: string, data: ClinicianUpdateRequest): Promise<ClinicianResponse> {
  const res = await fetch(`${BASE}/api/v1/clinicians/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_clinician(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clinicians/${id}`, {
    method: 'DELETE'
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

export async function create_medical_record(data: MedicalRecordCreateRequest): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medical_record(id: string): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medical_record(id: string, data: MedicalRecordUpdateRequest): Promise<MedicalRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_medical_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medical-records/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}