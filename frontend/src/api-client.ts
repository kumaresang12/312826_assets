import type { Patient, PatientCreate, PatientUpdate, IdentityVerification, Admission, AdmissionCreate, AdmissionUpdate, ClinicalAssessment, AssessmentCreate, AssessmentUpdate, DischargePlan, DischargePlanCreate, DischargePlanUpdate, PatientsListResponse, PatientsListParams, AdmissionsListResponse, AdmissionsListParams, AssessmentsListResponse, AssessmentsListParams, DischargePlansListResponse, DischargePlansListParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check() {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patients(params: PatientsListParams = {}): Promise<PatientsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_patient(data: PatientCreate): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient(patient_id: string): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient(patient_id: string, data: PatientUpdate): Promise<Patient> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function verify_patient_identity(patient_id: string, data: IdentityVerification) {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admissions(params: AdmissionsListParams = {}): Promise<AdmissionsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admissions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_admission(data: AdmissionCreate): Promise<Admission> {
  const res = await fetch(`${BASE}/api/v1/admissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_admission(admission_id: string): Promise<Admission> {
  const res = await fetch(`${BASE}/api/v1/admissions/${admission_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_admission(admission_id: string, data: AdmissionUpdate): Promise<Admission> {
  const res = await fetch(`${BASE}/api/v1/admissions/${admission_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assessments(params: AssessmentsListParams = {}): Promise<AssessmentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/assessments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_assessment(data: AssessmentCreate): Promise<ClinicalAssessment> {
  const res = await fetch(`${BASE}/api/v1/assessments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_assessment(assessment_id: string): Promise<ClinicalAssessment> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_assessment(assessment_id: string, data: AssessmentUpdate): Promise<ClinicalAssessment> {
  const res = await fetch(`${BASE}/api/v1/assessments/${assessment_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_discharge_plans(params: DischargePlansListParams = {}): Promise<DischargePlansListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/discharge-plans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_discharge_plan(data: DischargePlanCreate): Promise<DischargePlan> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_discharge_plan(plan_id: string): Promise<DischargePlan> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${plan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_discharge_plan(plan_id: string, data: DischargePlanUpdate): Promise<DischargePlan> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${plan_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}