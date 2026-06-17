import type { BedResponse, BedCreate, BedUpdate, BedListParams, BedListResponse, BedStatsResponse, PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, MedicationResponse, MedicationCreate, MedicationUpdate, MedicationAdminister, MedicationListParams, MedicationListResponse, RoundResponse, RoundCreate, RoundUpdate, RoundListParams, RoundListResponse, DischargeResponse, DischargeCreate, DischargeUpdate, DischargeListParams, DischargeListResponse } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
export async function create_bed(data: BedCreate): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_bed(bed_id: string): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_bed(bed_id: string, data: BedUpdate): Promise<BedResponse> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_bed(bed_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/beds/${bed_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_bed_stats(): Promise<BedStatsResponse> {
  const res = await fetch(`${BASE}/api/v1/beds/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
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
export async function list_medications(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication(data: MedicationCreate): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication(medication_id: string): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication(medication_id: string, data: MedicationUpdate): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medication(medication_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function administer_medication(medication_id: string, data: MedicationAdminister): Promise<MedicationResponse> {
  const res = await fetch(`${BASE}/api/v1/medications/${medication_id}/administer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_rounds(params: RoundListParams = {}): Promise<RoundListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/rounds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_round(data: RoundCreate): Promise<RoundResponse> {
  const res = await fetch(`${BASE}/api/v1/rounds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_round(round_id: string): Promise<RoundResponse> {
  const res = await fetch(`${BASE}/api/v1/rounds/${round_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_round(round_id: string, data: RoundUpdate): Promise<RoundResponse> {
  const res = await fetch(`${BASE}/api/v1/rounds/${round_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_round(round_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/rounds/${round_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_discharges(params: DischargeListParams = {}): Promise<DischargeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/discharges?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_discharge(data: DischargeCreate): Promise<DischargeResponse> {
  const res = await fetch(`${BASE}/api/v1/discharges`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_discharge(discharge_id: string): Promise<DischargeResponse> {
  const res = await fetch(`${BASE}/api/v1/discharges/${discharge_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_discharge(discharge_id: string, data: DischargeUpdate): Promise<DischargeResponse> {
  const res = await fetch(`${BASE}/api/v1/discharges/${discharge_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_discharge(discharge_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/discharges/${discharge_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function complete_discharge(discharge_id: string): Promise<DischargeResponse> {
  const res = await fetch(`${BASE}/api/v1/discharges/${discharge_id}/complete`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}