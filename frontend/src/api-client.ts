import type {
  TenantResponse, TenantCreate, TenantUpdate, TenantListParams,
  UserResponse, UserCreate, UserUpdate, UserListParams,
  StudentResponse, StudentCreate, StudentUpdate, StudentListParams,
  DocumentResponse, DocumentCreate,
  ProgramResponse, ProgramCreate, ProgramUpdate, ProgramListParams,
  CohortResponse, CohortCreate, CohortUpdate, CohortListParams,
  CourseResponse, CourseCreate, CourseUpdate, CourseListParams,
  SessionResponse, SessionCreate, SessionUpdate, SessionListParams,
  AttendanceResponse, AttendanceCreate, AttendanceUpdate, AttendanceListParams,
  LeaveRequestResponse, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListParams,
  BiometricDeviceResponse, BiometricDeviceCreate, BiometricDeviceUpdate, BiometricDeviceListParams,
  LocationResponse, LocationCreate, LocationUpdate, LocationListParams,
  DashboardOverview, DashboardWidgetResponse, DashboardWidgetCreate, DashboardWidgetUpdate,
  ReportResponse, ReportCreate, ReportListParams,
  ReportScheduleResponse, ReportScheduleCreate, ReportScheduleUpdate, ReportScheduleListParams,
  AuditLogResponse, AuditLogListParams,
  NotificationResponse, NotificationListParams,
  SystemSettingsResponse, SystemSettingsUpdate,
  PaginatedResponse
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
export async function health_check(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_tenants(params: TenantListParams = {}): Promise<PaginatedResponse<TenantResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/tenants?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_tenant(data: TenantCreate): Promise<TenantResponse> {
  const res = await fetch(`${API_BASE}/tenants`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_tenant(tenant_id: string): Promise<TenantResponse> {
  const res = await fetch(`${API_BASE}/tenants/${tenant_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_tenant(tenant_id: string, data: TenantUpdate): Promise<TenantResponse> {
  const res = await fetch(`${API_BASE}/tenants/${tenant_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_tenant(tenant_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/tenants/${tenant_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_users(params: UserListParams = {}): Promise<PaginatedResponse<UserResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<UserResponse> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_students(params: StudentListParams = {}): Promise<PaginatedResponse<StudentResponse>> {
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
export async function list_student_documents(student_id: string, params: { document_type?: string; page?: number; page_size?: number } = {}): Promise<PaginatedResponse<DocumentResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/students/${student_id}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_student_document(student_id: string, data: DocumentCreate): Promise<DocumentResponse> {
  const res = await fetch(`${API_BASE}/students/${student_id}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student_document(student_id: string, document_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}/documents/${document_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_student_duplicate(data: { email: string; first_name?: string; last_name?: string; date_of_birth?: string }): Promise<{ is_duplicate: boolean; matches: StudentResponse[]; confidence_score: number }> {
  const res = await fetch(`${API_BASE}/students/check-duplicate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_programs(params: ProgramListParams = {}): Promise<PaginatedResponse<ProgramResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreate): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/programs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(program_id: string): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(program_id: string, data: ProgramUpdate): Promise<ProgramResponse> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(program_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_cohorts(params: CohortListParams = {}): Promise<PaginatedResponse<CohortResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/cohorts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_cohort(data: CohortCreate): Promise<CohortResponse> {
  const res = await fetch(`${API_BASE}/cohorts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_cohort(cohort_id: string): Promise<CohortResponse> {
  const res = await fetch(`${API_BASE}/cohorts/${cohort_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_cohort(cohort_id: string, data: CohortUpdate): Promise<CohortResponse> {
  const res = await fetch(`${API_BASE}/cohorts/${cohort_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_cohort(cohort_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/cohorts/${cohort_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_courses(params: CourseListParams = {}): Promise<PaginatedResponse<CourseResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<CourseResponse> {
  const res = await fetch(`${API_BASE}/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<CourseResponse> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_sessions(params: SessionListParams = {}): Promise<PaginatedResponse<SessionResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_session(data: SessionCreate): Promise<SessionResponse> {
  const res = await fetch(`${API_BASE}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_session(session_id: string): Promise<SessionResponse> {
  const res = await fetch(`${API_BASE}/sessions/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_session(session_id: string, data: SessionUpdate): Promise<SessionResponse> {
  const res = await fetch(`${API_BASE}/sessions/${session_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_session(session_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/sessions/${session_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function generate_session_qrcode(session_id: string, data: { expiry_minutes?: number } = {}): Promise<{ qr_code_data: string; qr_code_image_url: string; expires_at: string; session_id: string }> {
  const res = await fetch(`${API_BASE}/sessions/${session_id}/qrcode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_records(params: AttendanceListParams = {}): Promise<PaginatedResponse<AttendanceResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/attendance?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function record_attendance(data: AttendanceCreate): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance(attendance_id: string): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance(attendance_id: string, data: AttendanceUpdate): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance(attendance_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/attendance/${attendance_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function check_in_qr(data: { qr_code_data: string; student_id: string; device_info?: string; location?: { latitude: number; longitude: number } }): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/check-in/qr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_in_biometric(data: { biometric_data: string; device_id: string; session_id?: string }): Promise<AttendanceResponse> {
  const res = await fetch(`${API_BASE}/attendance/check-in/biometric`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_record_attendance(data: { session_id: string; records: Array<{ student_id: string; status: string; notes?: string }> }): Promise<{ success_count: number; failed_count: number; records: AttendanceResponse[]; errors: Array<Record<string, unknown>> }> {
  const res = await fetch(`${API_BASE}/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leave_requests(params: LeaveRequestListParams = {}): Promise<PaginatedResponse<LeaveRequestResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/leave-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_leave_request(data: LeaveRequestCreate): Promise<LeaveRequestResponse> {
  const res = await fetch(`${API_BASE}/leave-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_leave_request(leave_request_id: string): Promise<LeaveRequestResponse> {
  const res = await fetch(`${API_BASE}/leave-requests/${leave_request_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_leave_request(leave_request_id: string, data: LeaveRequestUpdate): Promise<LeaveRequestResponse> {
  const res = await fetch(`${API_BASE}/leave-requests/${leave_request_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_leave_request(leave_request_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/leave-requests/${leave_request_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_leave_request(leave_request_id: string, data: { approver_notes?: string }): Promise<LeaveRequestResponse> {
  const res = await fetch(`${API_BASE}/leave-requests/${leave_request_id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_leave_request(leave_request_id: string, data: { rejection_reason: string }): Promise<LeaveRequestResponse> {
  const res = await fetch(`${API_BASE}/leave-requests/${leave_request_id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_biometric_devices(params: BiometricDeviceListParams = {}): Promise<PaginatedResponse<BiometricDeviceResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/biometric-devices?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function register_biometric_device(data: BiometricDeviceCreate): Promise<BiometricDeviceResponse> {
  const res = await fetch(`${API_BASE}/biometric-devices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_biometric_device(device_id: string): Promise<BiometricDeviceResponse> {
  const res = await fetch(`${API_BASE}/biometric-devices/${device_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_biometric_device(device_id: string, data: BiometricDeviceUpdate): Promise<BiometricDeviceResponse> {
  const res = await fetch(`${API_BASE}/biometric-devices/${device_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_biometric_device(device_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/biometric-devices/${device_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_locations(params: LocationListParams = {}): Promise<PaginatedResponse<LocationResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/locations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_location(data: LocationCreate): Promise<LocationResponse> {
  const res = await fetch(`${API_BASE}/locations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_location(location_id: string): Promise<LocationResponse> {
  const res = await fetch(`${API_BASE}/locations/${location_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_location(location_id: string, data: LocationUpdate): Promise<LocationResponse> {
  const res = await fetch(`${API_BASE}/locations/${location_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_location(location_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/locations/${location_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_overview(params: { tenant_id?: string; date_from?: string; date_to?: string } = {}): Promise<DashboardOverview> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/overview?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_trends(params: { tenant_id?: string; program_id?: string; cohort_id?: string; period?: string; date_from?: string; date_to?: string } = {}): Promise<{ period: string; data: Array<{ date: string; present_count: number; absent_count: number; late_count: number; excused_count: number; attendance_rate: number }> }> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/attendance-trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_dashboard_widgets(params: { user_id?: string } = {}): Promise<{ items: DashboardWidgetResponse[] }> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/dashboard/widgets?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_dashboard_widget(data: DashboardWidgetCreate): Promise<DashboardWidgetResponse> {
  const res = await fetch(`${API_BASE}/dashboard/widgets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_dashboard_widget(widget_id: string, data: DashboardWidgetUpdate): Promise<DashboardWidgetResponse> {
  const res = await fetch(`${API_BASE}/dashboard/widgets/${widget_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_dashboard_widget(widget_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/dashboard/widgets/${widget_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_reports(params: ReportListParams = {}): Promise<PaginatedResponse<ReportResponse>> {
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
export async function download_report(report_id: string, format: string = 'pdf'): Promise<Blob> {
  const res = await fetch(`${API_BASE}/reports/${report_id}/download?format=${format}`);
  if (!res.ok) throw new Error(await res.text());
  return res.blob();
}
export async function list_report_schedules(params: ReportScheduleListParams = {}): Promise<PaginatedResponse<ReportScheduleResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/report-schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_report_schedule(data: ReportScheduleCreate): Promise<ReportScheduleResponse> {
  const res = await fetch(`${API_BASE}/report-schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report_schedule(schedule_id: string): Promise<ReportScheduleResponse> {
  const res = await fetch(`${API_BASE}/report-schedules/${schedule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_report_schedule(schedule_id: string, data: ReportScheduleUpdate): Promise<ReportScheduleResponse> {
  const res = await fetch(`${API_BASE}/report-schedules/${schedule_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_report_schedule(schedule_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/report-schedules/${schedule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<PaginatedResponse<AuditLogResponse>> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams = {}): Promise<PaginatedResponse<NotificationResponse> & { unread_count: number }> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_notification_read(notification_id: string): Promise<NotificationResponse> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}/read`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function mark_all_notifications_read(data: { user_id: string }): Promise<{ updated_count: number }> {
  const res = await fetch(`${API_BASE}/notifications/mark-all-read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_system_settings(params: { tenant_id?: string } = {}): Promise<SystemSettingsResponse> {
  const q = buildParams(params);
  const res = await fetch(`${API_BASE}/settings/system?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_system_settings(data: SystemSettingsUpdate): Promise<SystemSettingsResponse> {
  const res = await fetch(`${API_BASE}/settings/system`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}