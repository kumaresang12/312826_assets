import type { 
  PatientResponse, 
  PatientRequest, 
  PatientsListParams, 
  PatientsListResponse,
  AppointmentResponse,
  AppointmentRequest,
  AppointmentsListParams,
  AppointmentsListResponse,
  BillResponse,
  BillRequest,
  BillsListParams,
  BillsListResponse,
  MedicationResponse,
  MedicationRequest,
  MedicationsListParams,
  MedicationsListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function delete_patient(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/patients/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_appointments(params: AppointmentsListParams = {}): Promise<AppointmentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(id: string, data: AppointmentRequest): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_bills(params: BillsListParams = {}): Promise<BillsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bills?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_bill(data: BillRequest): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bill(id: string): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_bill(id: string, data: BillRequest): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_bill(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_medications(params: MedicationsListParams = {}): Promise<MedicationsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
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

export async function delete_medication(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/medications/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}