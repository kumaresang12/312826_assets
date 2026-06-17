import type {
  LoginRequest, LoginResponse, Employee, EmployeeCreateRequest, EmployeeUpdateRequest,
  EmployeeListResponse, EmployeeListParams, Department, DepartmentCreateRequest,
  DepartmentUpdateRequest, DepartmentListResponse, DepartmentListParams, AttendanceRecord,
  AttendanceRecordListResponse, AttendanceRecordListParams, CheckInRequest, CheckOutRequest,
  TodayStatusResponse, Correction, CorrectionCreateRequest, CorrectionReviewRequest,
  CorrectionListResponse, CorrectionListParams, TeamAttendanceResponse, TeamAttendanceParams,
  TeamSummaryResponse, TeamSummaryParams, MyRecordsParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('access_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}
export async function get_health(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_employees(params: EmployeeListParams = {}): Promise<EmployeeListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/employees?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_employee(id: string): Promise<Employee> {
  const res = await fetch(`${API_BASE}/employees/${id}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_employee(data: EmployeeCreateRequest): Promise<Employee> {
  const res = await fetch(`${API_BASE}/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_employee(id: string, data: EmployeeUpdateRequest): Promise<Employee> {
  const res = await fetch(`${API_BASE}/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_employee(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/employees/${id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/departments?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(id: string): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments/${id}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreateRequest): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(id: string, data: DepartmentUpdateRequest): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/departments/${id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeader() }
  });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_in(data: CheckInRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_out(data: CheckOutRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/attendance/records?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance/records/${id}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_my_attendance_records(params: MyRecordsParams = {}): Promise<AttendanceRecordListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/attendance/my-records?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_today_status(): Promise<TodayStatusResponse> {
  const res = await fetch(`${API_BASE}/attendance/today-status`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_corrections(params: CorrectionListParams = {}): Promise<CorrectionListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/corrections?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_correction(id: string): Promise<Correction> {
  const res = await fetch(`${API_BASE}/corrections/${id}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_correction(data: CorrectionCreateRequest): Promise<Correction> {
  const res = await fetch(`${API_BASE}/corrections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function approve_correction(id: string, data?: CorrectionReviewRequest): Promise<Correction> {
  const res = await fetch(`${API_BASE}/corrections/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data || {})
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_correction(id: string, data: CorrectionReviewRequest): Promise<Correction> {
  const res = await fetch(`${API_BASE}/corrections/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_attendance(params: TeamAttendanceParams = {}): Promise<TeamAttendanceResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/team/attendance?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_team_summary(params: TeamSummaryParams = {}): Promise<TeamSummaryResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${API_BASE}/team/summary?${q}`, { headers: { ...getAuthHeader() } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}