import type { 
  DoctorCreate, 
  DoctorUpdate, 
  DoctorResponse, 
  DoctorListParams, 
  DoctorListResponse,
  AppointmentCreate,
  AppointmentUpdate,
  AppointmentResponse,
  AppointmentListParams,
  AppointmentListResponse,
  BillCreate,
  BillUpdate,
  BillResponse,
  BillListParams,
  BillListResponse,
  PaymentCreate
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctors(params: DoctorListParams = {}): Promise<DoctorListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_doctor(doctor: DoctorCreate): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(doctor),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor(id: string): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_doctor(id: string, doctor: DoctorUpdate): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(doctor),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_doctor(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(appointment: AppointmentCreate): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(appointment),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment(id: string, appointment: AppointmentUpdate): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(appointment),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_bills(params: BillListParams = {}): Promise<BillListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/bills?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_bill(bill: BillCreate): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bill),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_bill(id: string): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_bill(id: string, bill: BillUpdate): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bill),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function pay_bill(id: string, payment: PaymentCreate): Promise<BillResponse> {
  const res = await fetch(`${BASE}/api/v1/bills/${id}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payment),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}