import type { PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, AllergyResponse, AllergyCreate, AllergyListResponse, EncounterResponse, EncounterCreate, EncounterUpdate, EncounterListParams, EncounterListResponse, VitalSignsResponse, VitalSignsCreate, VitalSignsListResponse, MedicationOrderResponse, MedicationOrderCreate, MedicationOrderUpdate, MedicationOrderListParams, MedicationOrderListResponse, MedicationVerification, DashboardStats } from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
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
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_patient_allergies(patient_id: string): Promise<AllergyListResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}/allergies`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient_allergy(patient_id: string, data: AllergyCreate): Promise<AllergyResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/${patient_id}/allergies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_allergy(allergy_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/allergies/${allergy_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_encounters(params: EncounterListParams = {}): Promise<EncounterListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/encounters?${q}`);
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
export async function list_encounter_vital_signs(encounter_id: string): Promise<VitalSignsListResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}/vital-signs`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_vital_signs(encounter_id: string, data: VitalSignsCreate): Promise<VitalSignsResponse> {
  const res = await fetch(`${BASE}/api/v1/encounters/${encounter_id}/vital-signs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_medication_orders(params: MedicationOrderListParams = {}): Promise<MedicationOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/medication-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication_order(data: MedicationOrderCreate): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication_order(order_id: string): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${order_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication_order(order_id: string, data: MedicationOrderUpdate): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${order_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medication_order(order_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${order_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function verify_medication_order(order_id: string, data: MedicationVerification): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${order_id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${BASE}/api/v1/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}