import type {
  PatientRequest,
  PatientResponse,
  PatientListParams,
  PatientListResponse,
  MedicationRequest,
  MedicationResponse,
  MedicationListParams,
  MedicationListResponse,
  AdministrationRequest,
  AdministrationResponse,
  AdministrationListParams,
  AdministrationListResponse,
  LabResultRequest,
  LabResultResponse,
  LabResultListParams,
  LabResultListResponse,
  AuditLogListParams,
  AuditLogListResponse,
  HealthCheckResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<HealthCheckResponse> {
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

export async function create_patient(patient: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patient)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(id: string, patient: PatientRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patient)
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

export async function create_medication(medication: MedicationRequest): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(medication)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medication(id: string): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medication(id: string, medication: MedicationRequest): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(medication)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_administrations(params: AdministrationListParams = {}): Promise<AdministrationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/administrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_administration(administration: AdministrationRequest): Promise<AdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/administrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(administration)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_administration(id: string): Promise<AdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/administrations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_administration(id: string, administration: AdministrationRequest): Promise<AdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/administrations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(administration)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_lab_results(params: LabResultListParams = {}): Promise<LabResultListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/lab-results?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_lab_result(labResult: LabResultRequest): Promise<LabResultResponse> {
  const res = await fetch(`${BASE}/api/v1/lab-results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(labResult)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_lab_result(id: string): Promise<LabResultResponse> {
  const res = await fetch(`${BASE}/api/v1/lab-results/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_lab_result(id: string, labResult: LabResultRequest): Promise<LabResultResponse> {
  const res = await fetch(`${BASE}/api/v1/lab-results/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(labResult)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}