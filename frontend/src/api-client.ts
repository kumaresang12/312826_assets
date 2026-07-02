import type { 
  Student, 
  StudentRequest, 
  StudentsListResponse, 
  StudentsListParams,
  Class, 
  ClassRequest, 
  ClassesListResponse, 
  ClassesListParams,
  AttendanceRecord, 
  AttendanceRecordRequest, 
  AttendanceListResponse, 
  AttendanceListParams,
  Alert, 
  AlertRequest, 
  AlertsListResponse, 
  AlertsListParams,
  LeaveRequest, 
  LeaveRequestRequest, 
  LeaveRequestsListResponse, 
  LeaveRequestsListParams,
  DashboardStats,
  BulkAttendanceRequest,
  BulkAttendanceResponse,
  AttendanceReportParams,
  AttendanceReportResponse
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_students(params: StudentsListParams = {}): Promise<StudentsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: StudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student(id: string): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(id: string, data: StudentRequest): Promise<Student> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_classes(params: ClassesListParams = {}): Promise<ClassesListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: ClassRequest): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_class(id: string): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(id: string, data: ClassRequest): Promise<Class> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: AttendanceRecordRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_create_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: AttendanceRecordRequest): Promise<AttendanceRecord> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_alerts(params: AlertsListParams = {}): Promise<AlertsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_alert(data: AlertRequest): Promise<Alert> {
  const res = await fetch(`${BASE}/api/v1/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_alert(id: string): Promise<Alert> {
  const res = await fetch(`${BASE}/api/v1/alerts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_alert(id: string, data: AlertRequest): Promise<Alert> {
  const res = await fetch(`${BASE}/api/v1/alerts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(params: { date_from?: string; date_to?: string; program?: string } = {}): Promise<DashboardStats> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_attendance_report(params: AttendanceReportParams): Promise<AttendanceReportResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/reports/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_requests(params: LeaveRequestsListParams = {}): Promise<LeaveRequestsListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  const res = await fetch(`${BASE}/api/v1/leave-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_leave_request(data: LeaveRequestRequest): Promise<LeaveRequest> {
  const res = await fetch(`${BASE}/api/v1/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_leave_request(id: string): Promise<LeaveRequest> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_leave_request(id: string, data: { status: 'pending' | 'approved' | 'denied'; reviewer_notes?: string }): Promise<LeaveRequest> {
  const res = await fetch(`${BASE}/api/v1/leave-requests/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}