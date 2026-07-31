import type {
  PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse,
  EncounterResponse, EncounterCreate, EncounterUpdate, EncounterListParams, EncounterListResponse, PatientEncounterListParams,
  PrescriptionResponse, PrescriptionCreate, PrescriptionUpdate, PrescriptionListParams, PrescriptionListResponse, EncounterPrescriptionListResponse,
  DashboardStats, AuditLogListParams, AuditLogListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function buildParams<T extends object>(params: T): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q.toString();
}

export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const qs = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/patients${qs ? '?' + qs : ''}`);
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

export async function list_patient_encounters(patient_id: string, params: PatientEncounterListParams = {}): Promise<EncounterListResponse> {
  const qs = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}/encounters${qs ? '?' + qs : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_encounters(params: EncounterListParams = {}): Promise<EncounterListResponse> {
  const qs = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/encounters${qs ? '?' + qs : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_encounter(data: EncounterCreate): Promise<EncounterResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_encounter(encounter_id: string): Promise<EncounterResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_encounter(encounter_id: string, data: EncounterUpdate): Promise<EncounterResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_encounter(encounter_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_encounter_prescriptions(encounter_id: string): Promise<EncounterPrescriptionListResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}/prescriptions`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_prescriptions(params: PrescriptionListParams = {}): Promise<PrescriptionListResponse> {
  const qs = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/prescriptions${qs ? '?' + qs : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_prescription(data: PrescriptionCreate): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_prescription(prescription_id: string): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions/${prescription_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_prescription(prescription_id: string, data: PrescriptionUpdate): Promise<PrescriptionResponse> {
  const res = await fetch(`${BASE}/api/v1/prescriptions/${prescription_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_prescription(prescription_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/prescriptions/${prescription_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const qs = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/audit-logs${qs ? '?' + qs : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}