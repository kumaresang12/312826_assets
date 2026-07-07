import type {
  PatientListParams,
  PatientListResponse,
  PatientResponse,
  CreatePatientRequest,
  UpdatePatientRequest,
  ClinicalNoteListParams,
  ClinicalNoteListResponse,
  ClinicalNoteResponse,
  CreateClinicalNoteRequest,
  UpdateClinicalNoteRequest,
  ProviderListParams,
  ProviderListResponse,
  ProviderResponse,
  CreateProviderRequest,
  UpdateProviderRequest,
  DashboardStats
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function create_patient(data: CreatePatientRequest): Promise<PatientResponse> {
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

export async function update_patient(patient_id: string, data: UpdatePatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_clinical_notes(params: ClinicalNoteListParams = {}): Promise<ClinicalNoteListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clinical-notes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_clinical_note(data: CreateClinicalNoteRequest): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clinical_note(note_id: string): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_clinical_note(note_id: string, data: UpdateClinicalNoteRequest): Promise<ClinicalNoteResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_clinical_note(note_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/clinical-notes/${note_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_providers(params: ProviderListParams = {}): Promise<ProviderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/providers?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_provider(data: CreateProviderRequest): Promise<ProviderResponse> {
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

export async function update_provider(provider_id: string, data: UpdateProviderRequest): Promise<ProviderResponse> {
  const res = await fetch(`${BASE}/api/v1/providers/${provider_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_provider(provider_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/providers/${provider_id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}