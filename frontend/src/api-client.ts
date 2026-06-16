import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  ClassResponse, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse,
  EnrollmentResponse, EnrollmentCreate, EnrollmentListResponse,
  AttendanceRecordResponse, AttendanceRecordCreate, AttendanceRecordUpdate,
  AttendanceRecordListParams, AttendanceRecordListResponse,
  AttendanceBatchCreate, AttendanceBatchResponse,
  AttendanceSummary, DashboardStats,
  ChronicAbsenceParams, ChronicAbsenceResponse,
  AttendanceTrendParams, AttendanceTrendResponse,
  ReportResponse, ReportCreate, ReportListParams, ReportListResponse,
  HealthResponse, DownloadFormat
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams(params: object): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<HealthResponse> {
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
export async function get_student_attendance_summary(student_id: string, start_date?: string, end_date?: string): Promise<AttendanceSummary> {
  const q = buildParams({ start_date, end_date });
  const res = await fetch(`${API_BASE}/students/${student_id}/attendance-summary?${q}`);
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
export async function list_class_enrollments(class_id: string): Promise<EnrollmentListResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/enrollments`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function enroll_student_in_class(class_id: string, data: EnrollmentCreate): Promise<EnrollmentResponse> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_student_from_class(class_id: string, enrollment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/classes/${class_id}/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/attendance-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceRecordCreate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance-records`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_records_batch(data: AttendanceBatchCreate): Promise<AttendanceBatchResponse> {
  const res = await fetch(`${API_BASE}/attendance-records/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(record_id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(record_id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${API_BASE}/attendance-records/${record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_record(record_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/attendance-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(date?: string, class_id?: string): Promise<DashboardStats> {
  const q = buildParams({ date, class_id });
  const res = await fetch(`${API_BASE}/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_chronic_absences(params: ChronicAbsenceParams = {}): Promise<ChronicAbsenceResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/chronic-absences?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_trend(params: AttendanceTrendParams): Promise<AttendanceTrendResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/attendance-trend?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function generate_report(data: ReportCreate): Promise<ReportResponse> {
  const res = await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report(report_id: string): Promise<ReportResponse> {
  const res = await fetch(`${API_BASE}/reports/${report_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_report(report_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/reports/${report_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function download_report(report_id: string, format: DownloadFormat): Promise<Blob> {
  const res = await fetch(`${API_BASE}/reports/${report_id}/download?format=${format}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}