import type { 
  PatientRequest, 
  PatientResponse, 
  PatientListParams, 
  PatientListResponse,
  AdmissionRequest,
  AdmissionResponse,
  AdmissionListParams,
  AdmissionListResponse,
  ClinicalAssessmentRequest,
  ClinicalAssessmentResponse,
  ClinicalAssessmentListParams,
  ClinicalAssessmentListResponse,
  DischargePlanRequest,
  DischargePlanResponse,
  DischargePlanListParams,
  DischargePlanListResponse,
  VerifyPatientRequest,
  VerifyPatientResponse,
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

export async function delete_patient(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function verify_patient_identity(data: VerifyPatientRequest): Promise<VerifyPatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admission(id: string): Promise<AdmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/admissions/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_admission(id: string, data: AdmissionRequest): Promise<AdmissionResponse> {
  const res = await fetch(`${BASE}/api/v1/admissions/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clinical_assessments(params: ClinicalAssessmentListParams = {}): Promise<ClinicalAssessmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/clinical-assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_clinical_assessment(data: ClinicalAssessmentRequest): Promise<ClinicalAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_clinical_assessment(id: string): Promise<ClinicalAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-assessments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_clinical_assessment(id: string, data: ClinicalAssessmentRequest): Promise<ClinicalAssessmentResponse> {
  const res = await fetch(`${BASE}/api/v1/clinical-assessments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_discharge_plans(params: DischargePlanListParams = {}): Promise<DischargePlanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/discharge-plans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_discharge_plan(data: DischargePlanRequest): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_discharge_plan(id: string): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_discharge_plan(id: string, data: DischargePlanRequest): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}