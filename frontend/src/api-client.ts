import type { 
  PatientListParams, 
  PatientListResponse, 
  PatientRequest, 
  PatientResponse,
  ObservationListParams,
  ObservationListResponse,
  ObservationRequest,
  ObservationResponse,
  MedicationOrderListParams,
  MedicationOrderListResponse,
  MedicationOrderRequest,
  MedicationOrderResponse,
  MedicationOrderStatusUpdate
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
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

export async function get_observations(params: ObservationListParams = {}): Promise<ObservationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/observations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_observation(data: ObservationRequest): Promise<ObservationResponse> {
  const res = await fetch(`${BASE}/api/v1/observations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_observation(id: string): Promise<ObservationResponse> {
  const res = await fetch(`${BASE}/api/v1/observations/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_observation(id: string, data: ObservationRequest): Promise<ObservationResponse> {
  const res = await fetch(`${BASE}/api/v1/observations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_observation(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/observations/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_medication_orders(params: MedicationOrderListParams = {}): Promise<MedicationOrderListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/medication-orders?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_medication_order(data: MedicationOrderRequest): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_medication_order(id: string): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medication_order(id: string, data: MedicationOrderRequest): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_medication_order_status(id: string, data: MedicationOrderStatusUpdate): Promise<MedicationOrderResponse> {
  const res = await fetch(`${BASE}/api/v1/medication-orders/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}