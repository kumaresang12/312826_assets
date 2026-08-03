import type { LoginResponse, PatientResponse, PatientUpdateRequest, DoctorResponse, DoctorListResponse, DoctorListParams, AppointmentResponse, AppointmentCreateRequest, AppointmentListResponse, AppointmentListParams, AvailabilitySlotResponse, AvailabilitySlotCreateRequest, AvailabilitySlotUpdateRequest, AvailabilitySlotListResponse, DoctorAvailabilityParams, UserListResponse, UserListParams, AuditLogListResponse, AuditLogListParams, AdminAppointmentListParams } from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function login_user(data: { email: string; password: string }): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logout_user(): Promise<{ message: string }> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient_profile(): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_patient_profile(data: PatientUpdateRequest): Promise<PatientResponse> {
  const res = await fetch(`${BASE}/api/v1/patients/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_patient_appointments(params: AppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/patients/me/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment(data: AppointmentCreateRequest): Promise<AppointmentResponse> {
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

export async function cancel_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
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

export async function get_doctor_availability(id: string, params: DoctorAvailabilityParams = {}): Promise<AvailabilitySlotListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors/${id}/availability?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor_profile(): Promise<DoctorResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/me`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor_own_availability(params: DoctorAvailabilityParams = {}): Promise<AvailabilitySlotListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors/me/availability?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_availability_slot(data: AvailabilitySlotCreateRequest): Promise<AvailabilitySlotResponse> {
  const res = await fetch(`${BASE}/api/v1/doctors/me/availability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor_appointments(params: { date?: string; status?: string } = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors/me/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_availability_slot(id: string, data: AvailabilitySlotUpdateRequest): Promise<AvailabilitySlotResponse> {
  const res = await fetch(`${BASE}/api/v1/availability-slots/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_availability_slot(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/availability-slots/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_all_appointments(params: AdminAppointmentListParams = {}): Promise<AppointmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function approve_appointment(id: string): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/appointments/${id}/approve`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function reject_appointment(id: string, data: { reason?: string }): Promise<AppointmentResponse> {
  const res = await fetch(`${BASE}/api/v1/admin/appointments/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_all_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/admin/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/admin/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}