import type { DoctorRequest, DoctorResponse, DoctorListParams, DoctorListResponse, ScheduleRequest, ScheduleResponse, ScheduleListParams, ScheduleListResponse, BillRequest, BillResponse, BillListParams, BillListResponse } from './types';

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

export async function create_doctor(data: DoctorRequest): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor(id: string): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_doctor(id: string, data: DoctorRequest): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_doctor(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/doctors/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_schedules(params: ScheduleListParams = {}): Promise<ScheduleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_schedule(data: ScheduleRequest): Promise<ScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_schedule(id: string): Promise<ScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/schedules/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_schedule(id: string, data: ScheduleRequest): Promise<ScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/schedules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_schedule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/schedules/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_bills(params: BillListParams = {}): Promise<BillListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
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