import type { 
  EmployeeRequest, 
  EmployeeResponse, 
  EmployeeListParams, 
  EmployeeListResponse,
  AttendanceRequest,
  AttendanceUpdateRequest,
  AttendanceResponse,
  AttendanceListParams,
  AttendanceListResponse,
  ScheduleRequest,
  ScheduleResponse,
  ScheduleListParams,
  ScheduleListResponse,
  OvertimeRequestRequest,
  OvertimeRequestUpdateRequest,
  OvertimeRequestResponse,
  OvertimeRequestListParams,
  OvertimeRequestListResponse,
  AttendanceSummaryReport
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_employee(data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_employee(id: string, data: EmployeeRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: AttendanceRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_schedules(params: ScheduleListParams = {}): Promise<ScheduleListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_schedule(data: ScheduleRequest): Promise<ScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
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
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_schedule(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/schedules/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_overtime_requests(params: OvertimeRequestListParams = {}): Promise<OvertimeRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/overtime-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_overtime_request(data: OvertimeRequestRequest): Promise<OvertimeRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/overtime-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_overtime_request(id: string): Promise<OvertimeRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/overtime-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_overtime_request(id: string, data: OvertimeRequestUpdateRequest): Promise<OvertimeRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/overtime-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_summary_report(params: {
  date_from: string;
  date_to: string;
  department?: string;
  employee_id?: string;
  format?: 'json' | 'csv';
}): Promise<AttendanceSummaryReport> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}