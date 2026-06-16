export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
import type {
  StudentCreateRequest,
  StudentUpdateRequest,
  StudentResponse,
  StudentListParams,
  StudentListResponse,
  ClassCreateRequest,
  ClassUpdateRequest,
  ClassResponse,
  ClassListParams,
  ClassListResponse,
  RosterStudentResponse,
  EnrollmentCreateRequest,
  EnrollmentResponse,
  AttendanceCreateRequest,
  AttendanceUpdateRequest,
  AttendanceResponse,
  AttendanceListParams,
  AttendanceListResponse,
  AttendanceBulkCreateRequest,
  DashboardAnalyticsResponse,
  AttendanceSummaryResponse,
  AtRiskStudentsResponse,
  ReportGenerateRequest,
  ReportGenerateResponse,
  ReportResponse,
  SyncStudentsRequest,
  SyncAttendanceRequest,
  SyncJobResponse,
  AlertResponse,
  AlertListParams,
  AlertListResponse
} from './types';
export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (k === 'status' && Array.isArray(v)) {
      v.forEach(item => q.append('status', String(item)));
    } else if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_import_students(file: File, skip_duplicates: boolean = false): Promise<{ total_processed: number; successful: number; failed: number; errors: { row: number; message: string }[] }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('skip_duplicates', String(skip_duplicates));
  const res = await fetch(`${BASE}/api/v1/students/bulk-import`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_students(format: 'csv' | 'xlsx' | 'pdf', status?: string, program?: string): Promise<Blob> {
  const q = new URLSearchParams();
  q.set('format', format);
  if (status) q.set('status', status);
  if (program) q.set('program', program);
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function get_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_class(data: ClassCreateRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_class(id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_class(id: string, data: ClassUpdateRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_class(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_class_roster(id: string): Promise<{ class_id: string; students: RosterStudentResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/classes/${id}/roster`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${id}`, { method: 'DELETE' });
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
export async function record_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_record_attendance(data: AttendanceBulkCreateRequest): Promise<{ recorded_count: number; records: AttendanceResponse[] }> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance(id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_analytics(role?: string, date_from?: string, date_to?: string): Promise<DashboardAnalyticsResponse> {
  const q = new URLSearchParams();
  if (role) q.set('role', role);
  if (date_from) q.set('date_from', date_from);
  if (date_to) q.set('date_to', date_to);
  const res = await fetch(`${BASE}/api/v1/analytics/dashboard?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary(group_by: 'class' | 'student' | 'program' | 'date', class_id?: string, student_id?: string, program?: string, date_from?: string, date_to?: string): Promise<AttendanceSummaryResponse> {
  const q = new URLSearchParams();
  q.set('group_by', group_by);
  if (class_id) q.set('class_id', class_id);
  if (student_id) q.set('student_id', student_id);
  if (program) q.set('program', program);
  if (date_from) q.set('date_from', date_from);
  if (date_to) q.set('date_to', date_to);
  const res = await fetch(`${BASE}/api/v1/analytics/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_at_risk_students(threshold?: number, class_id?: string, program?: string, sort_by?: string, page?: number, page_size?: number): Promise<AtRiskStudentsResponse> {
  const q = new URLSearchParams();
  if (threshold !== undefined) q.set('threshold', String(threshold));
  if (class_id) q.set('class_id', class_id);
  if (program) q.set('program', program);
  if (sort_by) q.set('sort_by', sort_by);
  if (page) q.set('page', String(page));
  if (page_size) q.set('page_size', String(page_size));
  const res = await fetch(`${BASE}/api/v1/analytics/at-risk-students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function generate_report(data: ReportGenerateRequest): Promise<ReportGenerateResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report(id: string): Promise<ReportResponse | Blob> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}`);
  if (!res.ok) throw new Error(await res.text());
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }
  return res.blob();
}
export async function sync_students_from_sis(data: SyncStudentsRequest): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function sync_attendance_to_sis(data: SyncAttendanceRequest): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sync_job_status(id: string): Promise<SyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/sync/jobs/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_alerts(params: AlertListParams = {}): Promise<AlertListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (k === 'type' && Array.isArray(v)) {
      v.forEach(item => q.append('type', String(item)));
    } else if (k === 'status' && Array.isArray(v)) {
      v.forEach(item => q.append('status', String(item)));
    } else if (Array.isArray(v)) {
      v.forEach(item => q.append(k, String(item)));
    } else {
      q.set(k, String(v));
    }
  });
  const res = await fetch(`${BASE}/api/v1/alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function acknowledge_alert(id: string): Promise<AlertResponse> {
  const res = await fetch(`${BASE}/api/v1/alerts/${id}/acknowledge`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}