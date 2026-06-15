import type {
  StudentResponse, StudentListResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams,
  EmergencyContactResponse, EmergencyContactListResponse, EmergencyContactCreateRequest, EmergencyContactUpdateRequest, EmergencyContactListParams,
  ClassResponse, ClassListResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams, ClassEnrollmentResponse,
  AttendanceResponse, AttendanceListResponse, AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceListParams,
  BulkAttendanceRequest, BulkAttendanceResponse, AuditTrailListResponse,
  DashboardStatsResponse, AttendanceTrendsResponse, AttendanceTrendsParams,
  ChronicAbsenteeismResponse, ChronicAbsenteeismParams,
  DashboardWidgetsResponse, DashboardWidgetsUpdateRequest,
  NotificationResponse, NotificationListResponse, NotificationCreateRequest, NotificationUpdateRequest, NotificationListParams,
  ReportResponse, ReportListResponse, ReportGenerateRequest, ReportListParams,
  ReportScheduleResponse, ReportScheduleListResponse, ReportScheduleCreateRequest, ReportScheduleUpdateRequest, ReportScheduleListParams,
  UserResponse, UserListResponse, UserCreateRequest, UserUpdateRequest, UserListParams,
  AuditLogResponse, AuditLogListResponse, AuditLogListParams,
  SettingsResponse, SettingsUpdateRequest,
  AcademicYearResponse, AcademicYearListResponse, AcademicYearCreateRequest, AcademicYearUpdateRequest, AcademicYearListParams,
  BulkImportResponse, DuplicateStudentListResponse, MergeStudentsRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function buildParams(params: Record<string, unknown>): URLSearchParams {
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
  const q = buildParams(params as Record<string, unknown>);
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

export async function get_student(student_id: string): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_student(student_id: string, data: StudentUpdateRequest): Promise<StudentResponse> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function bulk_import_students(file: File, skip_duplicates: boolean = false): Promise<BulkImportResponse> {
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

export async function list_duplicate_students(params: { page?: number; page_size?: number } = {}): Promise<DuplicateStudentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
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

export async function export_students(format: 'pdf' | 'excel' | 'csv', include_emergency_contacts?: boolean, grade_level?: string, section?: string): Promise<Blob> {
  const q = buildParams({ format, include_emergency_contacts, grade_level, section } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_student_audit_trail(student_id: string, params: { page?: number; page_size?: number } = {}): Promise<AuditTrailListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/audit-trail?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_student_attendance(student_id: string, params: { start_date?: string; end_date?: string; page?: number; page_size?: number } = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_emergency_contacts(params: EmergencyContactListParams = {}): Promise<EmergencyContactListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/emergency-contacts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_emergency_contact(data: EmergencyContactCreateRequest): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_emergency_contact(contact_id: string): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${contact_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_emergency_contact(contact_id: string, data: EmergencyContactUpdateRequest): Promise<EmergencyContactResponse> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${contact_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_emergency_contact(contact_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/emergency-contacts/${contact_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_classes(params: ClassListParams = {}): Promise<ClassListResponse> {
  const q = buildParams(params as Record<string, unknown>);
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

export async function get_class(class_id: string): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_class(class_id: string, data: ClassUpdateRequest): Promise<ClassResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_class(class_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_class_students(class_id: string, params: { page?: number; page_size?: number } = {}): Promise<StudentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function add_student_to_class(class_id: string, student_id: string): Promise<ClassEnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student_id })
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function remove_student_from_class(class_id: string, student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/classes/${class_id}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_attendance(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function mark_attendance(data: AttendanceCreateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function bulk_mark_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_attendance(attendance_id: string, data: AttendanceUpdateRequest): Promise<AttendanceResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_attendance(attendance_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function get_attendance_audit_trail(attendance_id: string): Promise<AuditTrailListResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance/${attendance_id}/audit-trail`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_stats(date?: string): Promise<DashboardStatsResponse> {
  const q = buildParams({ date } as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_attendance_trends(params: AttendanceTrendsParams = {}): Promise<AttendanceTrendsResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/attendance-trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_chronic_absenteeism_alerts(params: ChronicAbsenteeismParams = {}): Promise<ChronicAbsenteeismResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/dashboard/chronic-absenteeism?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_dashboard_widgets(): Promise<DashboardWidgetsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/widgets`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_dashboard_widgets(data: DashboardWidgetsUpdateRequest): Promise<DashboardWidgetsResponse> {
  const res = await fetch(`${BASE}/api/v1/dashboard/widgets`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_notification(data: NotificationCreateRequest): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_notification(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_notification(notification_id: string, data: NotificationUpdateRequest): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_notification(notification_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function resend_notification(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${BASE}/api/v1/notifications/${notification_id}/resend`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function generate_report(data: ReportGenerateRequest): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_report(report_id: string): Promise<ReportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/${report_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_report(report_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/reports/${report_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function download_report(report_id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/reports/${report_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function list_report_schedules(params: ReportScheduleListParams = {}): Promise<ReportScheduleListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/report-schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_report_schedule(data: ReportScheduleCreateRequest): Promise<ReportScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/report-schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_report_schedule(schedule_id: string): Promise<ReportScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/report-schedules/${schedule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_report_schedule(schedule_id: string, data: ReportScheduleUpdateRequest): Promise<ReportScheduleResponse> {
  const res = await fetch(`${BASE}/api/v1/report-schedules/${schedule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_report_schedule(schedule_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/report-schedules/${schedule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_user(data: UserCreateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_user(user_id: string, data: UserUpdateRequest): Promise<UserResponse> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}

export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_audit_log(log_id: string): Promise<AuditLogResponse> {
  const res = await fetch(`${BASE}/api/v1/audit-logs/${log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_settings(): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_settings(data: SettingsUpdateRequest): Promise<SettingsResponse> {
  const res = await fetch(`${BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_academic_years(params: AcademicYearListParams = {}): Promise<AcademicYearListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/academic-years?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function create_academic_year(data: AcademicYearCreateRequest): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function get_academic_year(year_id: string): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${year_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function update_academic_year(year_id: string, data: AcademicYearUpdateRequest): Promise<AcademicYearResponse> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${year_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function delete_academic_year(year_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/academic-years/${year_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}