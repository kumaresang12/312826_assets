import type {
  BedResponse, BedCreate, BedUpdate, BedListResponse, BedListParams,
  PatientResponse, PatientCreate, PatientUpdate, PatientListResponse, PatientListParams,
  MedicationAdministrationResponse, MedicationAdministrationCreate, MedicationAdministrationUpdate, MedicationListResponse, MedicationListParams,
  NurseRoundResponse, NurseRoundCreate, NurseRoundUpdate, NurseRoundListResponse, NurseRoundListParams,
  DischargePlanResponse, DischargePlanCreate, DischargePlanUpdate, DischargePlanListResponse, DischargePlanListParams,
  DashboardStatsResponse
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_beds(params: BedListParams = {}): Promise<BedListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/beds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_bed(bed_id: string): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_bed(data: BedCreate): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_bed(bed_id: string, data: BedUpdate): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_bed(bed_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_medication_administrations(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medication-administrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication_administration(administration_id: string): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations/${administration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication_administration(data: MedicationAdministrationCreate): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication_administration(administration_id: string, data: MedicationAdministrationUpdate): Promise<MedicationAdministrationResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations/${administration_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medication_administration(administration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medication-administrations/${administration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_nurse_rounds(params: NurseRoundListParams = {}): Promise<NurseRoundListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/nurse-rounds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_nurse_round(round_id: string): Promise<NurseRoundResponse> {
  const res = await fetch(`${BASE}/api/v1/nurse-rounds/${round_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_nurse_round(data: NurseRoundCreate): Promise<NurseRoundResponse> {
  const res = await fetch(`${BASE}/api/v1/nurse-rounds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_nurse_round(round_id: string, data: NurseRoundUpdate): Promise<NurseRoundResponse> {
  const res = await fetch(`${BASE}/api/v1/nurse-rounds/${round_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_nurse_round(round_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/nurse-rounds/${round_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_discharge_plans(params: DischargePlanListParams = {}): Promise<DischargePlanListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/discharge-plans?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_discharge_plan(plan_id: string): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${plan_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_discharge_plan(data: DischargePlanCreate): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_discharge_plan(plan_id: string, data: DischargePlanUpdate): Promise<DischargePlanResponse> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${plan_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_discharge_plan(plan_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/discharge-plans/${plan_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}