import type {
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams, StudentListResponse,
  EmergencyContactResponse, EmergencyContactCreate, EmergencyContactUpdate,
  MedicalInfoResponse, MedicalInfoUpdate,
  AttendanceRecordResponse, AttendanceCreate, AttendanceCorrection, AttendanceListParams, AttendanceListResponse,
  ClassAttendanceResponse, DashboardStats, ChronicAbsenteesParams, ChronicAbsenteesResponse,
  AttendanceTrendsResponse, DashboardWidgetResponse, DashboardWidgetUpdate,
  NotificationResponse, NotificationCreate, NotificationListParams, NotificationListResponse,
  NotificationTemplateResponse, NotificationTemplateCreate, NotificationTemplateUpdate,
  ReportResponse, ReportCreate, ReportListParams, ReportListResponse,
  ScheduledReportResponse, ScheduledReportCreate, ScheduledReportUpdate,
  WorkflowResponse, WorkflowCreate, WorkflowUpdate,
  TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskListResponse,
  GradeResponse, GradeCreate, GradeUpdate,
  SectionResponse, SectionCreate, SectionUpdate,
  UserResponse, UserCreate, UserUpdate, UserListParams, UserListResponse,
  AuditLogListParams, AuditLogListResponse,
  SettingsResponse, SettingsUpdate,
  AcademicYearResponse, AcademicYearCreate, AcademicYearUpdate,
  DuplicatesResponse, BulkImportResponse, BulkAttendanceRequest, BulkAttendanceResponse,
  StudentAttendanceParams, StudentAttendanceResponse, TrendPeriod
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers }
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function health_check(): Promise<{ status: string; timestamp: string }> {
  return request('/health');
}

export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    q.set(k, String(v));
  });
  return request(`/students?${q}`);
}

export async function create_student(data: StudentCreate): Promise<StudentResponse> {
  return request('/students', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_student(student_id: string): Promise<StudentResponse> {
  return request(`/students/${student_id}`);
}

export async function update_student(student_id: string, data: StudentUpdate): Promise<StudentResponse> {
  return request(`/students/${student_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_student(student_id: string): Promise<void> {
  return request(`/students/${student_id}`, { method: 'DELETE' });
}

export async function bulk_import_students(file: File, skip_duplicates = false): Promise<BulkImportResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('skip_duplicates', String(skip_duplicates));
  const res = await fetch(`${BASE}/api/v1/students/bulk-import`, { method: 'POST', body: formData });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function list_duplicate_students(page = 1, page_size = 20): Promise<DuplicatesResponse> {
  return request(`/students/duplicates?page=${page}&page_size=${page_size}`);
}

export async function merge_duplicate_students(primary_student_id: string, merge_student_ids: string[]): Promise<StudentResponse> {
  return request('/students/duplicates/merge', { method: 'POST', body: JSON.stringify({ primary_student_id, merge_student_ids }) });
}

export async function export_students(format: 'pdf' | 'excel' | 'csv', params: { grade_level?: string; section?: string; status?: string } = {}): Promise<Blob> {
  const q = new URLSearchParams({ format });
  Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
  const res = await fetch(`${BASE}/api/v1/students/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function list_emergency_contacts(student_id: string): Promise<EmergencyContactResponse[]> {
  return request(`/students/${student_id}/emergency-contacts`);
}

export async function create_emergency_contact(student_id: string, data: EmergencyContactCreate): Promise<EmergencyContactResponse> {
  return request(`/students/${student_id}/emergency-contacts`, { method: 'POST', body: JSON.stringify(data) });
}

export async function update_emergency_contact(student_id: string, contact_id: string, data: EmergencyContactUpdate): Promise<EmergencyContactResponse> {
  return request(`/students/${student_id}/emergency-contacts/${contact_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_emergency_contact(student_id: string, contact_id: string): Promise<void> {
  return request(`/students/${student_id}/emergency-contacts/${contact_id}`, { method: 'DELETE' });
}

export async function get_medical_info(student_id: string): Promise<MedicalInfoResponse> {
  return request(`/students/${student_id}/medical-info`);
}

export async function update_medical_info(student_id: string, data: MedicalInfoUpdate): Promise<MedicalInfoResponse> {
  return request(`/students/${student_id}/medical-info`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function get_student_attendance(student_id: string, params: StudentAttendanceParams = {}): Promise<StudentAttendanceResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/students/${student_id}/attendance?${q}`);
}

export async function get_student_audit_log(student_id: string, page = 1, page_size = 20): Promise<AuditLogListResponse> {
  return request(`/students/${student_id}/audit-log?page=${page}&page_size=${page_size}`);
}

export async function list_attendance_records(params: AttendanceListParams = {}): Promise<AttendanceListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/attendance?${q}`);
}

export async function mark_attendance(data: AttendanceCreate): Promise<AttendanceRecordResponse> {
  return request('/attendance', { method: 'POST', body: JSON.stringify(data) });
}

export async function bulk_mark_attendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  return request('/attendance/bulk', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_attendance_record(attendance_id: string): Promise<AttendanceRecordResponse> {
  return request(`/attendance/${attendance_id}`);
}

export async function correct_attendance(attendance_id: string, data: AttendanceCorrection): Promise<AttendanceRecordResponse> {
  return request(`/attendance/${attendance_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function get_class_attendance(date: string, grade_level: string, section: string): Promise<ClassAttendanceResponse> {
  return request(`/attendance/by-class?date=${date}&grade_level=${grade_level}&section=${section}`);
}

export async function export_attendance(params: { format: 'pdf' | 'excel' | 'csv'; report_type: string; start_date: string; end_date: string; grade_level?: string; section?: string }): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
  const res = await fetch(`${BASE}/api/v1/attendance/export?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function get_dashboard_stats(date?: string): Promise<DashboardStats> {
  const q = date ? `?date=${date}` : '';
  return request(`/dashboard/stats${q}`);
}

export async function get_attendance_trends(period: TrendPeriod, grade_level?: string): Promise<AttendanceTrendsResponse> {
  let q = `?period=${period}`;
  if (grade_level) q += `&grade_level=${grade_level}`;
  return request(`/dashboard/attendance-trends${q}`);
}

export async function get_chronic_absentees(params: ChronicAbsenteesParams = {}): Promise<ChronicAbsenteesResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/dashboard/chronic-absentees?${q}`);
}

export async function list_dashboard_widgets(): Promise<DashboardWidgetResponse[]> {
  return request('/dashboard/widgets');
}

export async function update_dashboard_widgets(widgets: DashboardWidgetUpdate[]): Promise<DashboardWidgetResponse[]> {
  return request('/dashboard/widgets', { method: 'PUT', body: JSON.stringify(widgets) });
}

export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/notifications?${q}`);
}

export async function send_notification(data: NotificationCreate): Promise<NotificationResponse> {
  return request('/notifications', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_notification(notification_id: string): Promise<NotificationResponse> {
  return request(`/notifications/${notification_id}`);
}

export async function resend_notification(notification_id: string): Promise<NotificationResponse> {
  return request(`/notifications/${notification_id}/resend`, { method: 'POST' });
}

export async function list_notification_templates(params: { type?: string; channel?: string; language?: string } = {}): Promise<NotificationTemplateResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
  return request(`/notification-templates?${q}`);
}

export async function create_notification_template(data: NotificationTemplateCreate): Promise<NotificationTemplateResponse> {
  return request('/notification-templates', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_notification_template(template_id: string): Promise<NotificationTemplateResponse> {
  return request(`/notification-templates/${template_id}`);
}

export async function update_notification_template(template_id: string, data: NotificationTemplateUpdate): Promise<NotificationTemplateResponse> {
  return request(`/notification-templates/${template_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_notification_template(template_id: string): Promise<void> {
  return request(`/notification-templates/${template_id}`, { method: 'DELETE' });
}

export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/reports?${q}`);
}

export async function generate_report(data: ReportCreate): Promise<ReportResponse> {
  return request('/reports', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_report(report_id: string): Promise<ReportResponse> {
  return request(`/reports/${report_id}`);
}

export async function delete_report(report_id: string): Promise<void> {
  return request(`/reports/${report_id}`, { method: 'DELETE' });
}

export async function download_report(report_id: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/v1/reports/${report_id}/download`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}

export async function list_scheduled_reports(): Promise<ScheduledReportResponse[]> {
  return request('/scheduled-reports');
}

export async function create_scheduled_report(data: ScheduledReportCreate): Promise<ScheduledReportResponse> {
  return request('/scheduled-reports', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_scheduled_report(scheduled_report_id: string): Promise<ScheduledReportResponse> {
  return request(`/scheduled-reports/${scheduled_report_id}`);
}

export async function update_scheduled_report(scheduled_report_id: string, data: ScheduledReportUpdate): Promise<ScheduledReportResponse> {
  return request(`/scheduled-reports/${scheduled_report_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_scheduled_report(scheduled_report_id: string): Promise<void> {
  return request(`/scheduled-reports/${scheduled_report_id}`, { method: 'DELETE' });
}

export async function list_workflows(params: { type?: string; is_active?: boolean } = {}): Promise<WorkflowResponse[]> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/workflows?${q}`);
}

export async function create_workflow(data: WorkflowCreate): Promise<WorkflowResponse> {
  return request('/workflows', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_workflow(workflow_id: string): Promise<WorkflowResponse> {
  return request(`/workflows/${workflow_id}`);
}

export async function update_workflow(workflow_id: string, data: WorkflowUpdate): Promise<WorkflowResponse> {
  return request(`/workflows/${workflow_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_workflow(workflow_id: string): Promise<void> {
  return request(`/workflows/${workflow_id}`, { method: 'DELETE' });
}

export async function toggle_workflow(workflow_id: string, is_active: boolean): Promise<WorkflowResponse> {
  return request(`/workflows/${workflow_id}/toggle`, { method: 'POST', body: JSON.stringify({ is_active }) });
}

export async function list_tasks(params: TaskListParams = {}): Promise<TaskListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/tasks?${q}`);
}

export async function create_task(data: TaskCreate): Promise<TaskResponse> {
  return request('/tasks', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_task(task_id: string): Promise<TaskResponse> {
  return request(`/tasks/${task_id}`);
}

export async function update_task(task_id: string, data: TaskUpdate): Promise<TaskResponse> {
  return request(`/tasks/${task_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_task(task_id: string): Promise<void> {
  return request(`/tasks/${task_id}`, { method: 'DELETE' });
}

export async function list_grades(): Promise<GradeResponse[]> {
  return request('/grades');
}

export async function create_grade(data: GradeCreate): Promise<GradeResponse> {
  return request('/grades', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_grade(grade_id: string, data: GradeUpdate): Promise<GradeResponse> {
  return request(`/grades/${grade_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_grade(grade_id: string): Promise<void> {
  return request(`/grades/${grade_id}`, { method: 'DELETE' });
}

export async function list_sections(grade_id?: string): Promise<SectionResponse[]> {
  const q = grade_id ? `?grade_id=${grade_id}` : '';
  return request(`/sections${q}`);
}

export async function create_section(data: SectionCreate): Promise<SectionResponse> {
  return request('/sections', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_section(section_id: string, data: SectionUpdate): Promise<SectionResponse> {
  return request(`/sections/${section_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_section(section_id: string): Promise<void> {
  return request(`/sections/${section_id}`, { method: 'DELETE' });
}

export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/users?${q}`);
}

export async function create_user(data: UserCreate): Promise<UserResponse> {
  return request('/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function get_user(user_id: string): Promise<UserResponse> {
  return request(`/users/${user_id}`);
}

export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  return request(`/users/${user_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_user(user_id: string): Promise<void> {
  return request(`/users/${user_id}`, { method: 'DELETE' });
}

export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '') q.set(k, String(v)); });
  return request(`/audit-logs?${q}`);
}

export async function get_settings(): Promise<SettingsResponse> {
  return request('/settings');
}

export async function update_settings(data: SettingsUpdate): Promise<SettingsResponse> {
  return request('/settings', { method: 'PUT', body: JSON.stringify(data) });
}

export async function list_academic_years(): Promise<AcademicYearResponse[]> {
  return request('/academic-years');
}

export async function create_academic_year(data: AcademicYearCreate): Promise<AcademicYearResponse> {
  return request('/academic-years', { method: 'POST', body: JSON.stringify(data) });
}

export async function update_academic_year(academic_year_id: string, data: AcademicYearUpdate): Promise<AcademicYearResponse> {
  return request(`/academic-years/${academic_year_id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function delete_academic_year(academic_year_id: string): Promise<void> {
  return request(`/academic-years/${academic_year_id}`, { method: 'DELETE' });
}