import type { 
  Department, 
  Doctor, 
  TimeSlot, 
  AppointmentRequest, 
  CreateAppointmentRequest, 
  UpdateAppointmentRequest, 
  AppointmentRequestListParams, 
  AppointmentRequestList,
  Appointment,
  AppointmentListParams,
  AppointmentList,
  DoctorSchedule,
  CreateDoctorSchedule,
  UpdateDoctorSchedule,
  DoctorScheduleListParams,
  AnalyticsDashboard,
  AnalyticsDashboardParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_departments(): Promise<Department[]> {
  const res = await fetch(`${BASE}/api/v1/departments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctors(params: { department_id?: string } = {}): Promise<Doctor[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_doctor_availability(id: string, date_from: string, date_to: string): Promise<TimeSlot[]> {
  const q = new URLSearchParams({ date_from, date_to });
  const res = await fetch(`${BASE}/api/v1/doctors/${id}/availability?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment_requests(params: AppointmentRequestListParams = {}): Promise<AppointmentRequestList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointment-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_appointment_request(data: CreateAppointmentRequest): Promise<AppointmentRequest> {
  const res = await fetch(`${BASE}/api/v1/appointment-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment_request(id: string): Promise<AppointmentRequest> {
  const res = await fetch(`${BASE}/api/v1/appointment-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_appointment_request_status(id: string, data: UpdateAppointmentRequest): Promise<AppointmentRequest> {
  const res = await fetch(`${BASE}/api/v1/appointment-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointments(params: AppointmentListParams = {}): Promise<AppointmentList> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/appointments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_appointment(id: string): Promise<Appointment> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function cancel_appointment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/appointments/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_doctor_schedules(params: DoctorScheduleListParams = {}): Promise<DoctorSchedule[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/doctor-schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_doctor_schedule(data: CreateDoctorSchedule): Promise<DoctorSchedule> {
  const res = await fetch(`${BASE}/api/v1/doctor-schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_doctor_schedule(id: string, data: UpdateDoctorSchedule): Promise<DoctorSchedule> {
  const res = await fetch(`${BASE}/api/v1/doctor-schedules/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_doctor_schedule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/doctor-schedules/${id}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_analytics_dashboard(params: AnalyticsDashboardParams = {}): Promise<AnalyticsDashboard> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}