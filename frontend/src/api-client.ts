import type { PatientResponse, PatientRequest, PatientListParams, PatientListResponse, MedicationResponse, MedicationRequest, MedicationListParams, MedicationListResponse, VitalSignResponse, VitalSignRequest, VitalSignListParams, VitalSignListResponse } from './types';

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

export async function update_patient(id: string, data: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medications(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_medication(data: MedicationRequest): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medication(id: string): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medication(id: string, data: MedicationRequest): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vital_signs(params: VitalSignListParams = {}): Promise<VitalSignListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/vital-signs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_vital_sign(data: VitalSignRequest): Promise<VitalSignResponse> {
  const res = await fetch(`${BASE}/api/v1/vital-signs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_vital_sign(id: string): Promise<VitalSignResponse> {
  const res = await fetch(`${BASE}/api/v1/vital-signs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_vital_sign(id: string, data: VitalSignRequest): Promise<VitalSignResponse> {
  const res = await fetch(`${BASE}/api/v1/vital-signs/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_vital_sign(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/vital-signs/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}