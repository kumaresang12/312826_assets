import type {
  EmployeeResponse, EmployeeCreate, EmployeeUpdate, EmployeeListParams, EmployeeListResponse,
  AttendanceResponse, AttendanceListParams, AttendanceListResponse, AttendanceSummary,
  CheckInRequest, CheckOutRequest,
  LeaveRequestResponse, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListParams, LeaveRequestListResponse,
  LeaveDecisionRequest,
  LeaveBalanceResponse, LeaveBalanceUpdate, LeaveBalanceListParams, LeaveBalanceListResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function health_check(): Promise<{ status: string }> {
  return request(`${BASE}/api/v1/health`);
}

export async function list_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${BASE}/api/v1/employees?${q}`);
}

export async function create_employee(data: EmployeeCreate): Promise<EmployeeResponse> {
  return request(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function get_employee(employee_id: string): Promise<EmployeeResponse> {
  return request(`${BASE}/api/v1/employees/${employee_id}`);
}

export async function update_employee(employee_id: string, data: EmployeeUpdate): Promise<EmployeeResponse> {
  return request(`${BASE}/api/v1/employees/${employee_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function delete_employee(employee_id: string): Promise<void> {
  return request(`${BASE}/api/v1/employees/${employee_id}`, { method: 'DELETE' });
}

export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${BASE}/api/v1/attendance?${q}`);
}

export async function check_in(data: CheckInRequest): Promise<AttendanceResponse> {
  return request(`${BASE}/api/v1/attendance/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function check_out(attendance_id: string, data: CheckOutRequest): Promise<AttendanceResponse> {
  return request(`${BASE}/api/v1/attendance/${attendance_id}/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function get_attendance_summary(date?: string): Promise<AttendanceSummary> {
  const q = new URLSearchParams();
  if (date) q.set('date', date);
  return request(`${BASE}/api/v1/attendance/summary?${q}`);
}

export async function list_leave_requests(params: LeaveRequestListParams = {}): Promise<LeaveRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${BASE}/api/v1/leave-requests?${q}`);
}

export async function create_leave_request(data: LeaveRequestCreate): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function get_leave_request(leave_request_id: string): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}`);
}

export async function update_leave_request(leave_request_id: string, data: LeaveRequestUpdate): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function delete_leave_request(leave_request_id: string): Promise<void> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}`, { method: 'DELETE' });
}

export async function approve_leave_request(leave_request_id: string, data: LeaveDecisionRequest): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function reject_leave_request(leave_request_id: string, data: LeaveDecisionRequest): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function request_changes_leave_request(leave_request_id: string, data: LeaveDecisionRequest): Promise<LeaveRequestResponse> {
  return request(`${BASE}/api/v1/leave-requests/${leave_request_id}/request-changes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export async function list_leave_balances(params: LeaveBalanceListParams = {}): Promise<LeaveBalanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`${BASE}/api/v1/leave-balances?${q}`);
}

export async function get_leave_balance(employee_id: string, year?: number): Promise<LeaveBalanceResponse> {
  const q = new URLSearchParams();
  if (year) q.set('year', String(year));
  return request(`${BASE}/api/v1/leave-balances/${employee_id}?${q}`);
}

export async function update_leave_balance(employee_id: string, data: LeaveBalanceUpdate): Promise<LeaveBalanceResponse> {
  return request(`${BASE}/api/v1/leave-balances/${employee_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}