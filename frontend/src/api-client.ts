import type {
  PatientResponse, PatientCreate, PatientUpdate, PatientListParams, PatientListResponse, PatientSummary,
  ConsultationResponse, ConsultationCreate, ConsultationUpdate, ConsultationListParams, ConsultationListResponse,
  PrescriptionResponse, PrescriptionCreate, PrescriptionUpdate, PrescriptionListParams, PrescriptionListResponse,
  MedicationResponse, MedicationCreate, MedicationUpdate, MedicationListParams, MedicationListResponse,
  VitalsCreate, VitalsResponse, DashboardStats
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_patients(params: PatientListParams = {}): Promise<PatientListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/patients?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_patient(data: PatientCreate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_patient(patient_id: string): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_patient(patient_id: string, data: PatientUpdate): Promise<PatientResponse> {
  const res = await fetch(`${API}/patients/${patient_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_patient(patient_id: string): Promise<void> {
  const res = await fetch(`${API}/patients/${patient_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_patient_summary(patient_id: string): Promise<PatientSummary> {
  const res = await fetch(`${API}/patients/${patient_id}/summary`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_consultations(params: ConsultationListParams = {}): Promise<ConsultationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/consultations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_consultation(data: ConsultationCreate): Promise<ConsultationResponse> {
  const res = await fetch(`${API}/consultations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_consultation(consultation_id: string): Promise<ConsultationResponse> {
  const res = await fetch(`${API}/consultations/${consultation_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_consultation(consultation_id: string, data: ConsultationUpdate): Promise<ConsultationResponse> {
  const res = await fetch(`${API}/consultations/${consultation_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_consultation(consultation_id: string): Promise<void> {
  const res = await fetch(`${API}/consultations/${consultation_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function add_vitals(consultation_id: string, data: VitalsCreate): Promise<VitalsResponse> {
  const res = await fetch(`${API}/consultations/${consultation_id}/vitals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_prescriptions(params: PrescriptionListParams = {}): Promise<PrescriptionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/prescriptions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_prescription(data: PrescriptionCreate): Promise<PrescriptionResponse> {
  const res = await fetch(`${API}/prescriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_prescription(prescription_id: string): Promise<PrescriptionResponse> {
  const res = await fetch(`${API}/prescriptions/${prescription_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_prescription(prescription_id: string, data: PrescriptionUpdate): Promise<PrescriptionResponse> {
  const res = await fetch(`${API}/prescriptions/${prescription_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_prescription(prescription_id: string): Promise<void> {
  const res = await fetch(`${API}/prescriptions/${prescription_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_medications(params: MedicationListParams = {}): Promise<MedicationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API}/medications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_medication(data: MedicationCreate): Promise<MedicationResponse> {
  const res = await fetch(`${API}/medications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_medication(medication_id: string): Promise<MedicationResponse> {
  const res = await fetch(`${API}/medications/${medication_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_medication(medication_id: string, data: MedicationUpdate): Promise<MedicationResponse> {
  const res = await fetch(`${API}/medications/${medication_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_medication(medication_id: string): Promise<void> {
  const res = await fetch(`${API}/medications/${medication_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(): Promise<DashboardStats> {
  const res = await fetch(`${API}/dashboard/stats`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}