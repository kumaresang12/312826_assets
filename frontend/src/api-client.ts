import type {
  LoginRequest,
  LoginResponse,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
  EmployeeResponse,
  EmployeeListResponse,
  EmployeeListParams,
  CheckInRequest,
  CheckOutRequest,
  AttendanceRecordResponse,
  AttendanceRecordListResponse,
  AttendanceRecordListParams,
  TodayAttendanceResponse,
  CorrectionRequestCreateRequest,
  CorrectionRequestUpdateRequest,
  CorrectionRequestResponse,
  CorrectionRequestListResponse,
  CorrectionRequestListParams,
  DepartmentCreateRequest,
  DepartmentUpdateRequest,
  DepartmentResponse,
  DepartmentListResponse,
  DepartmentListParams,
  DashboardSummaryResponse,
  DashboardSummaryParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/auth/logout`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/employees?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(id: string): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_employee(data: EmployeeCreateRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_employee(id: string, data: EmployeeUpdateRequest): Promise<EmployeeResponse> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/employees/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_in(data: CheckInRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_out(data: CheckOutRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_today_attendance(employee_id: string): Promise<TodayAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/today?employee_id=${employee_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance/records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/records/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_correction_requests(params: CorrectionRequestListParams = {}): Promise<CorrectionRequestListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/correction-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_correction_request(id: string): Promise<CorrectionRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/correction-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_correction_request(data: CorrectionRequestCreateRequest): Promise<CorrectionRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/correction-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_correction_request(id: string, data: CorrectionRequestUpdateRequest): Promise<CorrectionRequestResponse> {
  const res = await fetch(`${BASE}/api/v1/correction-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreateRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(id: string, data: DepartmentUpdateRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_summary(params: DashboardSummaryParams = {}): Promise<DashboardSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}