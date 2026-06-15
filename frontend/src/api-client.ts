import type {
  User, UserCreate, UserUpdate, UserListResponse, UserListParams,
  Student, StudentCreate, StudentUpdate, StudentListResponse, StudentListParams, AttendanceSummary,
  Department, DepartmentCreate, DepartmentUpdate, DepartmentListResponse, DepartmentListParams, DepartmentAnalytics,
  Course, CourseCreate, CourseUpdate, CourseListResponse, CourseListParams, CourseRoster,
  Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListResponse, EnrollmentListParams,
  AttendanceRecord, AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordListResponse, AttendanceRecordListParams,
  BulkAttendanceCreate, BulkAttendanceUpdate, BulkAttendanceResponse,
  AttendanceSession, AttendanceSessionCreate, AttendanceSessionUpdate, AttendanceSessionListResponse, AttendanceSessionListParams,
  SISIntegration, SISIntegrationCreate, SISIntegrationUpdate, SISIntegrationListResponse, SISIntegrationListParams,
  SISSyncRequest, SISSyncJob, SISSyncJobListResponse, SISSyncJobListParams,
  AuditLog, AuditLogListResponse, AuditLogListParams,
  Notification, NotificationCreate, NotificationListResponse, NotificationListParams, MarkAllReadRequest, MarkAllReadResponse,
  Report, ReportCreate, ReportListResponse, ReportListParams, ReportDownload,
  DashboardStats, DashboardStatsParams, AttendanceTrends, AttendanceTrendsParams,
  AtRiskStudentListResponse, AtRiskStudentListParams,
  AlertRule, AlertRuleCreate, AlertRuleUpdate, AlertRuleListResponse, AlertRuleListParams,
  SystemSettings, SystemSettingsUpdate
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API = `${BASE}/api/v1`;
function buildParams(params: Record<string, unknown>): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${API}/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${API}/users/${user_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API}/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${API}/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${API}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  const res = await fetch(`${API}/students/${student_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_student_attendance_summary(student_id: string, params: { start_date?: string; end_date?: string; course_id?: string } = {}): Promise<AttendanceSummary> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/students/${student_id}/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreate): Promise<Department> {
  const res = await fetch(`${API}/departments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(department_id: string): Promise<Department> {
  const res = await fetch(`${API}/departments/${department_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(department_id: string, data: DepartmentUpdate): Promise<Department> {
  const res = await fetch(`${API}/departments/${department_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(department_id: string): Promise<void> {
  const res = await fetch(`${API}/departments/${department_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_department_analytics(department_id: string, params: { start_date?: string; end_date?: string } = {}): Promise<DepartmentAnalytics> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/departments/${department_id}/analytics?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<Course> {
  const res = await fetch(`${API}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<Course> {
  const res = await fetch(`${API}/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<Course> {
  const res = await fetch(`${API}/courses/${course_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${API}/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_course_roster(course_id: string, params: { include_photos?: boolean } = {}): Promise<CourseRoster> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/courses/${course_id}/roster?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${API}/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/attendance-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceRecordCreate): Promise<AttendanceRecord> {
  const res = await fetch(`${API}/attendance-records`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(attendance_record_id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${API}/attendance-records/${attendance_record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(attendance_record_id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecord> {
  const res = await fetch(`${API}/attendance-records/${attendance_record_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_record(attendance_record_id: string): Promise<void> {
  const res = await fetch(`${API}/attendance-records/${attendance_record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_create_attendance_records(data: BulkAttendanceCreate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API}/attendance-records/bulk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_update_attendance_records(data: BulkAttendanceUpdate): Promise<BulkAttendanceResponse> {
  const res = await fetch(`${API}/attendance-records/bulk-update`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function undo_attendance_record(attendance_record_id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${API}/attendance-records/${attendance_record_id}/undo`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_sessions(params: AttendanceSessionListParams = {}): Promise<AttendanceSessionListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/attendance-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_session(data: AttendanceSessionCreate): Promise<AttendanceSession> {
  const res = await fetch(`${API}/attendance-sessions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_session(session_id: string): Promise<AttendanceSession> {
  const res = await fetch(`${API}/attendance-sessions/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_session(session_id: string, data: AttendanceSessionUpdate): Promise<AttendanceSession> {
  const res = await fetch(`${API}/attendance-sessions/${session_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function submit_attendance_session(session_id: string): Promise<AttendanceSession> {
  const res = await fetch(`${API}/attendance-sessions/${session_id}/submit`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_sis_integrations(params: SISIntegrationListParams = {}): Promise<SISIntegrationListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/sis-integrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_sis_integration(data: SISIntegrationCreate): Promise<SISIntegration> {
  const res = await fetch(`${API}/sis-integrations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sis_integration(integration_id: string): Promise<SISIntegration> {
  const res = await fetch(`${API}/sis-integrations/${integration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_sis_integration(integration_id: string, data: SISIntegrationUpdate): Promise<SISIntegration> {
  const res = await fetch(`${API}/sis-integrations/${integration_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_sis_integration(integration_id: string): Promise<void> {
  const res = await fetch(`${API}/sis-integrations/${integration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function trigger_sis_sync(integration_id: string, data: SISSyncRequest): Promise<SISSyncJob> {
  const res = await fetch(`${API}/sis-integrations/${integration_id}/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_sis_sync_jobs(params: SISSyncJobListParams = {}): Promise<SISSyncJobListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/sis-sync-jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_sis_sync_job(job_id: string): Promise<SISSyncJob> {
  const res = await fetch(`${API}/sis-sync-jobs/${job_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_audit_log(audit_log_id: string): Promise<AuditLog> {
  const res = await fetch(`${API}/audit-logs/${audit_log_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_notification(data: NotificationCreate): Promise<Notification> {
  const res = await fetch(`${API}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API}/notifications/${notification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_notification(notification_id: string): Promise<void> {
  const res = await fetch(`${API}/notifications/${notification_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function mark_notification_read(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API}/notifications/${notification_id}/mark-read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(data: MarkAllReadRequest): Promise<MarkAllReadResponse> {
  const res = await fetch(`${API}/notifications/mark-all-read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_report(data: ReportCreate): Promise<Report> {
  const res = await fetch(`${API}/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report(report_id: string): Promise<Report> {
  const res = await fetch(`${API}/reports/${report_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_report(report_id: string): Promise<void> {
  const res = await fetch(`${API}/reports/${report_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function download_report(report_id: string): Promise<ReportDownload> {
  const res = await fetch(`${API}/reports/${report_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_stats(params: DashboardStatsParams = {}): Promise<DashboardStats> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_trends(params: AttendanceTrendsParams): Promise<AttendanceTrends> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/dashboard/attendance-trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_at_risk_students(params: AtRiskStudentListParams = {}): Promise<AtRiskStudentListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/dashboard/at-risk-students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_alert_rules(params: AlertRuleListParams = {}): Promise<AlertRuleListResponse> {
  const q = buildParams(params as unknown as Record<string, unknown>);
  const res = await fetch(`${API}/alert-rules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_alert_rule(data: AlertRuleCreate): Promise<AlertRule> {
  const res = await fetch(`${API}/alert-rules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_alert_rule(rule_id: string): Promise<AlertRule> {
  const res = await fetch(`${API}/alert-rules/${rule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_alert_rule(rule_id: string, data: AlertRuleUpdate): Promise<AlertRule> {
  const res = await fetch(`${API}/alert-rules/${rule_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_alert_rule(rule_id: string): Promise<void> {
  const res = await fetch(`${API}/alert-rules/${rule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_system_settings(): Promise<SystemSettings> {
  const res = await fetch(`${API}/system-settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_system_settings(data: SystemSettingsUpdate): Promise<SystemSettings> {
  const res = await fetch(`${API}/system-settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}