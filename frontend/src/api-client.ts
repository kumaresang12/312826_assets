import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  DuplicateListResponse, MergeStudentsRequest, BulkImportResult,
  EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactListParams, EmergencyContactListResponse,
  ClassResponse, ClassCreate, ClassUpdate, ClassListParams, ClassListResponse, ClassStudentsParams,
  AttendanceRecordResponse, AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceListParams, AttendanceListResponse,
  BulkAttendanceRequest, BulkAttendanceResponse, AttendanceSummary, AttendanceExportParams,
  DashboardStats, AttendanceTrendsParams, AttendanceTrendsResponse, ChronicAbsenteeismParams, ChronicAbsenteeismResponse,
  UserResponse, UserCreate, UserUpdate, UserListParams, UserListResponse,
  NotificationResponse, NotificationCreate, NotificationUpdate, NotificationListParams, NotificationListResponse,
  ReportResponse, ReportCreate, ReportListParams, ReportListResponse,
  ScheduledReportResponse, ScheduledReportCreate, ScheduledReportUpdate, ScheduledReportListParams, ScheduledReportListResponse,
  AuditLogListParams, AuditLogListResponse,
  SettingsResponse, SettingsUpdate,
  AcademicYearResponse, AcademicYearCreate, AcademicYearUpdate, AcademicYearListParams, AcademicYearListResponse,
  StudentExportParams
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function buildParams(params: object): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}

export async function health_check(): Promise<{ status: string }> {
  const res = await fetch(`${BASE}/api/v1/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_student(data: StudentCreate): Promise<StudentResponse> {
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

export async function update_student(id: string, data: StudentUpdate): Promise<StudentResponse> {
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

export async function bulk_import_students(file: File, skip_duplicates: boolean = false): Promise<BulkImportResult> {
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

export async function list_duplicate_students(params: { page?: number; page_size?: number } = {}): Promise<DuplicateListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students/duplicates?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function merge_students(data: MergeStudentsRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/merge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function export_students(params: StudentExportParams): Promise<Blob> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_student_attendance_summary(id: string, params: { start_date?: string; end_date?: string } = {}): Promise<AttendanceSummary> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students/${id}/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_audit_logs(id: string, params: { page?: number; page_size?: number } = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/students/${id}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_emergency_contacts(params: EmergencyContactListParams = {}): Promise<EmergencyContactListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/emergency-contacts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_emergency_contact(data: EmergencyContactCreate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_emergency_contact(id: string): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_emergency_contact(id: string, data: EmergencyContactUpdate): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_emergency_contact(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/classes?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_class(data: ClassCreate): Promise<ClassResponse> {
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

export async function update_class(id: string, data: ClassUpdate): Promise<ClassResponse> {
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

export async function list_class_students(id: string, params: ClassStudentsParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/classes/${id}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_attendance_record(data: AttendanceRecordCreate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_create_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_record(id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance_record(id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance_record(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function export_attendance(params: AttendanceExportParams): Promise<Blob> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/attendance/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_dashboard_stats(params: { date?: string } = {}): Promise<DashboardStats> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_trends(params: AttendanceTrendsParams): Promise<AttendanceTrendsResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/dashboard/attendance-trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chronic_absenteeism_alerts(params: ChronicAbsenteeismParams = {}): Promise<ChronicAbsenteeismResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/dashboard/chronic-absenteeism?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_notification(data: NotificationCreate): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_notification(id: string, data: NotificationUpdate): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function resend_notification(id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${id}/resend`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_report(data: ReportCreate): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_report(id: string): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_report(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_report(id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/reports/${id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function list_scheduled_reports(params: ScheduledReportListParams = {}): Promise<ScheduledReportListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/scheduled-reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_scheduled_report(data: ScheduledReportCreate): Promise<ScheduledReportResponse> {
  const res = await fetch(`${BASE}/api/v1/scheduled-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_scheduled_report(id: string): Promise<ScheduledReportResponse> {
  const res = await fetch(`${BASE}/api/v1/scheduled-reports/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_scheduled_report(id: string, data: ScheduledReportUpdate): Promise<ScheduledReportResponse> {
  const res = await fetch(`${BASE}/api/v1/scheduled-reports/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_scheduled_report(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/scheduled-reports/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_academic_years(params: AcademicYearListParams = {}): Promise<AcademicYearListResponse> {
  const q = buildParams(params);
  const res = await fetch(`${BASE}/api/v1/academic-years?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_academic_year(data: AcademicYearCreate): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_academic_year(id: string): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_academic_year(id: string, data: AcademicYearUpdate): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_academic_year(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}