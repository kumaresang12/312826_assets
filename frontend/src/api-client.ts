import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  ClassResponse, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse,
  EnrollmentCreate, EnrollmentResponse, ClassRosterResponse,
  CheckInRequest, CheckOutRequest, MarkAbsentRequest,
  AttendanceRecordResponse, AttendanceRecordUpdate, AttendanceRecordListParams, AttendanceRecordListResponse,
  AttendanceHistoryParams, DashboardSummaryResponse, DashboardParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams<T extends object>(params: T): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_student_attendance_history(student_id: string, params: AttendanceHistoryParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/students/${student_id}/attendance-history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreate): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(class_id: string, data: ClassUpdate): Promise<ClassResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_class_roster(class_id: string, date?: string): Promise<ClassRosterResponse> {
  const q = buildParams({ date });
  const res = await fetch(`${API_BASE}/classes/${class_id}/roster?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function enroll_student(class_id: string, data: EnrollmentCreate): Promise<EnrollmentResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function unenroll_student(class_id: string, student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/enrollments/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_in_student(data: CheckInRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/check-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_out_student(data: CheckOutRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/check-out`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/attendance/records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(record_id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(record_id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_absent(data: MarkAbsentRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance/mark-absent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_summary(params: DashboardParams = {}): Promise<DashboardSummaryResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}