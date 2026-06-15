import type {
  LoginRequest, RefreshTokenRequest, AuthTokenResponse, MfaSetupResponse, MfaVerifyRequest,
  UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
  DepartmentCreateRequest, DepartmentUpdateRequest, DepartmentResponse, DepartmentListResponse,
  StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
  TermCreateRequest, TermUpdateRequest, TermResponse, TermListResponse,
  CourseCreateRequest, CourseUpdateRequest, CourseResponse, CourseListResponse, CourseRosterResponse,
  ClassSessionCreateRequest, ClassSessionUpdateRequest, ClassSessionResponse, ClassSessionListResponse,
  EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentResponse, EnrollmentListResponse,
  BulkEnrollmentRequest, BulkOperationResponse,
  AttendanceMarkRequest, AttendanceUpdateRequest, AttendanceUndoRequest, AttendanceRecordResponse, AttendanceRecordListResponse,
  SessionAttendanceResponse, BulkAttendanceRequest, AttendanceSubmitRequest, AttendanceSubmitResponse,
  OfflineSyncRequest, OfflineSyncResponse, OfflineSyncListResponse,
  SisIntegrationCreateRequest, SisIntegrationUpdateRequest, SisIntegrationResponse, SisIntegrationListResponse,
  SisSyncTriggerRequest, SisSyncJobResponse, SisSyncJobListResponse, SisConnectionTestResponse,
  ReportGenerateRequest, ReportResponse, ReportListResponse, ReportDownloadResponse,
  ReportScheduleCreateRequest, ReportScheduleUpdateRequest, ReportScheduleResponse, ReportScheduleListResponse,
  DashboardOverviewResponse, AttendanceTrendResponse, AtRiskStudentListResponse, CourseAttendanceSummaryListResponse,
  NotificationResponse, NotificationListResponse,
  AlertRuleCreateRequest, AlertRuleUpdateRequest, AlertRuleResponse, AlertRuleListResponse,
  AuditLogResponse, AuditLogListResponse,
  SystemSettingsResponse, SystemSettingsUpdateRequest,
  UserPreferencesResponse, UserPreferencesUpdateRequest
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

function buildParams(params: object): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) v.forEach(item => q.append(k, String(item)));
    else q.set(k, String(v));
  });
  return q.toString();
}

export const health_check = () => request<{ status: string; timestamp: string }>('/health');
export const login = (data: LoginRequest) => request<AuthTokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) });
export const logout = () => request<void>('/auth/logout', { method: 'POST' });
export const refresh_token = (data: RefreshTokenRequest) => request<AuthTokenResponse>('/auth/refresh', { method: 'POST', body: JSON.stringify(data) });
export const setup_mfa = () => request<MfaSetupResponse>('/auth/mfa/setup', { method: 'POST' });
export const verify_mfa = (data: MfaVerifyRequest) => request<AuthTokenResponse>('/auth/mfa/verify', { method: 'POST', body: JSON.stringify(data) });

export const get_users = (params: { role?: string; status?: string; department_id?: string; search?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<UserListResponse>(`/users?${buildParams(params)}`);
export const create_user = (data: UserCreateRequest) => request<UserResponse>('/users', { method: 'POST', body: JSON.stringify(data) });
export const get_user = (user_id: string) => request<UserResponse>(`/users/${user_id}`);
export const update_user = (user_id: string, data: UserUpdateRequest) => request<UserResponse>(`/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_user = (user_id: string) => request<void>(`/users/${user_id}`, { method: 'DELETE' });

export const get_departments = (params: { search?: string; is_active?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<DepartmentListResponse>(`/departments?${buildParams(params)}`);
export const create_department = (data: DepartmentCreateRequest) => request<DepartmentResponse>('/departments', { method: 'POST', body: JSON.stringify(data) });
export const get_department = (department_id: string) => request<DepartmentResponse>(`/departments/${department_id}`);
export const update_department = (department_id: string, data: DepartmentUpdateRequest) => request<DepartmentResponse>(`/departments/${department_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_department = (department_id: string) => request<void>(`/departments/${department_id}`, { method: 'DELETE' });

export const get_students = (params: { department_id?: string; status?: string; grade_level?: string; search?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<StudentListResponse>(`/students?${buildParams(params)}`);
export const create_student = (data: StudentCreateRequest) => request<StudentResponse>('/students', { method: 'POST', body: JSON.stringify(data) });
export const get_student = (student_id: string) => request<StudentResponse>(`/students/${student_id}`);
export const update_student = (student_id: string, data: StudentUpdateRequest) => request<StudentResponse>(`/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_student = (student_id: string) => request<void>(`/students/${student_id}`, { method: 'DELETE' });
export const get_student_attendance_history = (student_id: string, params: { course_id?: string; start_date?: string; end_date?: string; status?: string; page?: number; page_size?: number } = {}) =>
  request<AttendanceRecordListResponse>(`/students/${student_id}/attendance?${buildParams(params)}`);

export const get_courses = (params: { term_id?: string; department_id?: string; instructor_id?: string; status?: string; search?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<CourseListResponse>(`/courses?${buildParams(params)}`);
export const create_course = (data: CourseCreateRequest) => request<CourseResponse>('/courses', { method: 'POST', body: JSON.stringify(data) });
export const get_course = (course_id: string) => request<CourseResponse>(`/courses/${course_id}`);
export const update_course = (course_id: string, data: CourseUpdateRequest) => request<CourseResponse>(`/courses/${course_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_course = (course_id: string) => request<void>(`/courses/${course_id}`, { method: 'DELETE' });
export const get_course_roster = (course_id: string, params: { search?: string; enrollment_status?: string } = {}) =>
  request<CourseRosterResponse>(`/courses/${course_id}/roster?${buildParams(params)}`);
export const get_course_sessions = (course_id: string, params: { start_date?: string; end_date?: string; page?: number; page_size?: number } = {}) =>
  request<ClassSessionListResponse>(`/courses/${course_id}/sessions?${buildParams(params)}`);
export const create_class_session = (course_id: string, data: ClassSessionCreateRequest) =>
  request<ClassSessionResponse>(`/courses/${course_id}/sessions`, { method: 'POST', body: JSON.stringify(data) });

export const get_terms = (params: { is_active?: boolean; search?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<TermListResponse>(`/terms?${buildParams(params)}`);
export const create_term = (data: TermCreateRequest) => request<TermResponse>('/terms', { method: 'POST', body: JSON.stringify(data) });
export const get_term = (term_id: string) => request<TermResponse>(`/terms/${term_id}`);
export const update_term = (term_id: string, data: TermUpdateRequest) => request<TermResponse>(`/terms/${term_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_term = (term_id: string) => request<void>(`/terms/${term_id}`, { method: 'DELETE' });

export const get_enrollments = (params: { course_id?: string; student_id?: string; term_id?: string; status?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<EnrollmentListResponse>(`/enrollments?${buildParams(params)}`);
export const create_enrollment = (data: EnrollmentCreateRequest) => request<EnrollmentResponse>('/enrollments', { method: 'POST', body: JSON.stringify(data) });
export const get_enrollment = (enrollment_id: string) => request<EnrollmentResponse>(`/enrollments/${enrollment_id}`);
export const update_enrollment = (enrollment_id: string, data: EnrollmentUpdateRequest) => request<EnrollmentResponse>(`/enrollments/${enrollment_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_enrollment = (enrollment_id: string) => request<void>(`/enrollments/${enrollment_id}`, { method: 'DELETE' });
export const bulk_enroll_students = (data: BulkEnrollmentRequest) => request<BulkOperationResponse>('/enrollments/bulk', { method: 'POST', body: JSON.stringify(data) });

export const get_class_session = (session_id: string) => request<ClassSessionResponse>(`/class-sessions/${session_id}`);
export const update_class_session = (session_id: string, data: ClassSessionUpdateRequest) => request<ClassSessionResponse>(`/class-sessions/${session_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_class_session = (session_id: string) => request<void>(`/class-sessions/${session_id}`, { method: 'DELETE' });
export const get_session_attendance = (session_id: string, params: { status?: string } = {}) =>
  request<SessionAttendanceResponse>(`/class-sessions/${session_id}/attendance?${buildParams(params)}`);

export const get_attendance_records = (params: { session_id?: string; student_id?: string; course_id?: string; status?: string; start_date?: string; end_date?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) => request<AttendanceRecordListResponse>(`/attendance?${buildParams(params)}`);
export const mark_attendance = (data: AttendanceMarkRequest) => request<AttendanceRecordResponse>('/attendance', { method: 'POST', body: JSON.stringify(data) });
export const get_attendance_record = (attendance_id: string) => request<AttendanceRecordResponse>(`/attendance/${attendance_id}`);
export const update_attendance = (attendance_id: string, data: AttendanceUpdateRequest) => request<AttendanceRecordResponse>(`/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const undo_attendance = (attendance_id: string, data: AttendanceUndoRequest) => request<AttendanceRecordResponse>(`/attendance/${attendance_id}/undo`, { method: 'POST', body: JSON.stringify(data) });
export const bulk_mark_attendance = (data: BulkAttendanceRequest) => request<BulkOperationResponse>('/attendance/bulk', { method: 'POST', body: JSON.stringify(data) });
export const submit_attendance = (data: AttendanceSubmitRequest) => request<AttendanceSubmitResponse>('/attendance/submit', { method: 'POST', body: JSON.stringify(data) });

export const get_pending_sync_items = (params: { device_id: string; status?: string; page?: number; page_size?: number }) =>
  request<OfflineSyncListResponse>(`/offline-sync?${buildParams(params)}`);
export const sync_offline_data = (data: OfflineSyncRequest) => request<OfflineSyncResponse>('/offline-sync', { method: 'POST', body: JSON.stringify(data) });

export const get_sis_integrations = (params: { status?: string; provider?: string; page?: number; page_size?: number } = {}) =>
  request<SisIntegrationListResponse>(`/sis-integrations?${buildParams(params)}`);
export const create_sis_integration = (data: SisIntegrationCreateRequest) => request<SisIntegrationResponse>('/sis-integrations', { method: 'POST', body: JSON.stringify(data) });
export const get_sis_integration = (integration_id: string) => request<SisIntegrationResponse>(`/sis-integrations/${integration_id}`);
export const update_sis_integration = (integration_id: string, data: SisIntegrationUpdateRequest) => request<SisIntegrationResponse>(`/sis-integrations/${integration_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_sis_integration = (integration_id: string) => request<void>(`/sis-integrations/${integration_id}`, { method: 'DELETE' });
export const trigger_sis_sync = (integration_id: string, data: SisSyncTriggerRequest) => request<SisSyncJobResponse>(`/sis-integrations/${integration_id}/sync`, { method: 'POST', body: JSON.stringify(data) });
export const test_sis_connection = (integration_id: string) => request<SisConnectionTestResponse>(`/sis-integrations/${integration_id}/test`, { method: 'POST' });

export const get_sis_sync_jobs = (params: { integration_id?: string; status?: string; sync_type?: string; start_date?: string; end_date?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<SisSyncJobListResponse>(`/sis-sync-jobs?${buildParams(params)}`);
export const get_sis_sync_job = (job_id: string) => request<SisSyncJobResponse>(`/sis-sync-jobs/${job_id}`);
export const cancel_sis_sync_job = (job_id: string) => request<SisSyncJobResponse>(`/sis-sync-jobs/${job_id}/cancel`, { method: 'POST' });

export const get_reports = (params: { report_type?: string; status?: string; start_date?: string; end_date?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<ReportListResponse>(`/reports?${buildParams(params)}`);
export const generate_report = (data: ReportGenerateRequest) => request<ReportResponse>('/reports', { method: 'POST', body: JSON.stringify(data) });
export const get_report = (report_id: string) => request<ReportResponse>(`/reports/${report_id}`);
export const delete_report = (report_id: string) => request<void>(`/reports/${report_id}`, { method: 'DELETE' });
export const download_report = (report_id: string) => request<ReportDownloadResponse>(`/reports/${report_id}/download`);

export const get_report_schedules = (params: { report_type?: string; frequency?: string; is_active?: boolean; page?: number; page_size?: number } = {}) =>
  request<ReportScheduleListResponse>(`/report-schedules?${buildParams(params)}`);
export const create_report_schedule = (data: ReportScheduleCreateRequest) => request<ReportScheduleResponse>('/report-schedules', { method: 'POST', body: JSON.stringify(data) });
export const get_report_schedule = (schedule_id: string) => request<ReportScheduleResponse>(`/report-schedules/${schedule_id}`);
export const update_report_schedule = (schedule_id: string, data: ReportScheduleUpdateRequest) => request<ReportScheduleResponse>(`/report-schedules/${schedule_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_report_schedule = (schedule_id: string) => request<void>(`/report-schedules/${schedule_id}`, { method: 'DELETE' });

export const get_dashboard_overview = (params: { term_id?: string; department_id?: string; date_range?: string; start_date?: string; end_date?: string } = {}) =>
  request<DashboardOverviewResponse>(`/dashboard/overview?${buildParams(params)}`);
export const get_attendance_trends = (params: { term_id?: string; department_id?: string; course_id?: string; granularity?: string; start_date: string; end_date: string }) =>
  request<AttendanceTrendResponse>(`/dashboard/attendance-trends?${buildParams(params)}`);
export const get_at_risk_students = (params: { term_id?: string; department_id?: string; threshold?: number; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<AtRiskStudentListResponse>(`/dashboard/at-risk-students?${buildParams(params)}`);
export const get_course_attendance_summary = (params: { term_id?: string; department_id?: string; instructor_id?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<CourseAttendanceSummaryListResponse>(`/dashboard/course-summary?${buildParams(params)}`);

export const get_notifications = (params: { type?: string; category?: string; is_read?: boolean; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<NotificationListResponse>(`/notifications?${buildParams(params)}`);
export const get_notification = (notification_id: string) => request<NotificationResponse>(`/notifications/${notification_id}`);
export const delete_notification = (notification_id: string) => request<void>(`/notifications/${notification_id}`, { method: 'DELETE' });
export const mark_notification_read = (notification_id: string) => request<NotificationResponse>(`/notifications/${notification_id}/read`, { method: 'POST' });
export const mark_all_notifications_read = () => request<{ updated_count: number }>('/notifications/read-all', { method: 'POST' });

export const get_alert_rules = (params: { type?: string; is_active?: boolean; page?: number; page_size?: number } = {}) =>
  request<AlertRuleListResponse>(`/alert-rules?${buildParams(params)}`);
export const create_alert_rule = (data: AlertRuleCreateRequest) => request<AlertRuleResponse>('/alert-rules', { method: 'POST', body: JSON.stringify(data) });
export const get_alert_rule = (rule_id: string) => request<AlertRuleResponse>(`/alert-rules/${rule_id}`);
export const update_alert_rule = (rule_id: string, data: AlertRuleUpdateRequest) => request<AlertRuleResponse>(`/alert-rules/${rule_id}`, { method: 'PUT', body: JSON.stringify(data) });
export const delete_alert_rule = (rule_id: string) => request<void>(`/alert-rules/${rule_id}`, { method: 'DELETE' });

export const get_audit_logs = (params: { user_id?: string; action?: string; entity_type?: string; entity_id?: string; result?: string; start_date?: string; end_date?: string; sort_by?: string; order?: string; page?: number; page_size?: number } = {}) =>
  request<AuditLogListResponse>(`/audit-logs?${buildParams(params)}`);
export const get_audit_log = (log_id: string) => request<AuditLogResponse>(`/audit-logs/${log_id}`);

export const get_system_settings = () => request<SystemSettingsResponse>('/settings/system');
export const update_system_settings = (data: SystemSettingsUpdateRequest) => request<SystemSettingsResponse>('/settings/system', { method: 'PUT', body: JSON.stringify(data) });
export const get_user_preferences = () => request<UserPreferencesResponse>('/settings/user');
export const update_user_preferences = (data: UserPreferencesUpdateRequest) => request<UserPreferencesResponse>('/settings/user', { method: 'PUT', body: JSON.stringify(data) });