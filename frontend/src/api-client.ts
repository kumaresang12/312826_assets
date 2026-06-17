import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, TriageAssessmentCreate, TriageAssessmentResponse, BedResponse, BedCreate, BedUpdate, BedListParams, BedListResponse, MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationListParams, MedicationListResponse, AdministerMedicationInput, AssignBedInput, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function perform_triage(patient_id: string, data: TriageAssessmentCreate): Promise<TriageAssessmentResponse> {
  const res = await fetch(`${API_BASE}/patients/${patient_id}/triage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_beds(params: BedListParams = {}): Promise<BedListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/beds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_bed(data: BedCreate): Promise<BedResponse> {
  const res = await fetch(`${API_BASE}/beds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_bed(bed_id: string): Promise<BedResponse> {
  const res = await fetch(`${API_BASE}/beds/${bed_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_bed(bed_id: string, data: BedUpdate): Promise<BedResponse> {
  const res = await fetch(`${API_BASE}/beds/${bed_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_bed(bed_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/beds/${bed_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function assign_bed(bed_id: string, data: AssignBedInput): Promise<BedResponse> {
  const res = await fetch(`${API_BASE}/beds/${bed_id}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function release_bed(bed_id: string): Promise<BedResponse> {
  const res = await fetch(`${API_BASE}/beds/${bed_id}/release`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_medications(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication_order(data: MedicationOrderCreate): Promise<MedicationOrderResponse> {
  const res = await fetch(`${API_BASE}/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication_order(medication_id: string): Promise<MedicationOrderResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication_order(medication_id: string, data: MedicationOrderUpdate): Promise<MedicationOrderResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function cancel_medication_order(medication_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function administer_medication(medication_id: string, data: AdministerMedicationInput): Promise<MedicationOrderResponse> {
  const res = await fetch(`${API_BASE}/medications/${medication_id}/administer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}