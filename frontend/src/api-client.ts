import type {
  Student, StudentCreate, StudentUpdate, StudentListResponse, StudentListParams,
  DocumentListResponse, DocumentCreate, Document, AttendanceSummary,
  Program, ProgramCreate, ProgramUpdate, ProgramListResponse, ProgramListParams,
  Batch, BatchCreate, BatchUpdate, BatchListResponse, BatchListParams,
  Course, CourseCreate, CourseUpdate, CourseListResponse, CourseListParams,
  Instructor, InstructorCreate, InstructorUpdate, InstructorListResponse, InstructorListParams,
  Schedule, ScheduleCreate, ScheduleUpdate, ScheduleListResponse, ScheduleListParams,
  AttendanceSession, AttendanceSessionCreate, AttendanceSessionUpdate, AttendanceSessionListResponse, AttendanceSessionListParams,
  QRCodeResponse,
  AttendanceRecord, AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordListResponse, AttendanceRecordListParams,
  BulkAttendanceRecordCreate, BulkAttendanceResult, QRCheckIn, BiometricCheckIn,
  LeaveRequest, LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestListResponse, LeaveRequestListParams, LeaveApproval, LeaveRejection,
  Department, DepartmentCreate, DepartmentUpdate, DepartmentListResponse, DepartmentListParams,
  Room, RoomCreate, RoomUpdate, RoomListResponse, RoomListParams,
  Report, ReportCreate, ReportUpdate, ReportListResponse, ReportListParams, ReportRunParameters, ReportResult, ExportResponse,
  DashboardOverview, AttendanceTrends, RealTimeStats,
  Alert, AlertListResponse, AlertListParams,
  Notification, NotificationCreate, NotificationListResponse, NotificationListParams, BulkNotificationCreate, BulkNotificationResult,
  Enrollment, EnrollmentCreate, EnrollmentUpdate, EnrollmentListResponse, EnrollmentListParams, BulkEnrollmentCreate, BulkEnrollmentResult,
  User, UserCreate, UserUpdate, UserListResponse, UserListParams,
  SystemSettings, SystemSettingsUpdate,
  AuditLogListResponse, AuditLogListParams
} from './types';
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const API_BASE = `${BASE}/api/v1`;
function buildParams(params: Record<string, unknown>): URLSearchParams {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === '' || v === null) return;
    if (Array.isArray(v)) { v.forEach(item => q.append(k, String(item))); }
    else { q.set(k, String(v)); }
  });
  return q;
}
export async function get_health(): Promise<{ status: string; timestamp: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_students(params: StudentListParams = {}): Promise<StudentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/students?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_student(data: StudentCreate): Promise<Student> {
  const res = await fetch(`${API_BASE}/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student(student_id: string): Promise<Student> {
  const res = await fetch(`${API_BASE}/students/${student_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_student(student_id: string, data: StudentUpdate): Promise<Student> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_student_documents(student_id: string, params: { document_type?: string; page?: number; page_size?: number } = {}): Promise<DocumentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/students/${student_id}/documents?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function upload_student_document(student_id: string, data: DocumentCreate): Promise<Document> {
  const res = await fetch(`${API_BASE}/students/${student_id}/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_student_attendance_summary(student_id: string, params: { start_date?: string; end_date?: string; course_id?: string } = {}): Promise<AttendanceSummary> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/students/${student_id}/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_programs(params: ProgramListParams = {}): Promise<ProgramListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreate): Promise<Program> {
  const res = await fetch(`${API_BASE}/programs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(program_id: string): Promise<Program> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(program_id: string, data: ProgramUpdate): Promise<Program> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(program_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/programs/${program_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_batches(params: BatchListParams = {}): Promise<BatchListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/batches?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_batch(data: BatchCreate): Promise<Batch> {
  const res = await fetch(`${API_BASE}/batches`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_batch(batch_id: string): Promise<Batch> {
  const res = await fetch(`${API_BASE}/batches/${batch_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_batch(batch_id: string, data: BatchUpdate): Promise<Batch> {
  const res = await fetch(`${API_BASE}/batches/${batch_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_batch(batch_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/batches/${batch_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreate): Promise<Course> {
  const res = await fetch(`${API_BASE}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<Course> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdate): Promise<Course> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_instructors(params: InstructorListParams = {}): Promise<InstructorListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/instructors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_instructor(data: InstructorCreate): Promise<Instructor> {
  const res = await fetch(`${API_BASE}/instructors`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_instructor(instructor_id: string): Promise<Instructor> {
  const res = await fetch(`${API_BASE}/instructors/${instructor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_instructor(instructor_id: string, data: InstructorUpdate): Promise<Instructor> {
  const res = await fetch(`${API_BASE}/instructors/${instructor_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_instructor(instructor_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/instructors/${instructor_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_schedules(params: ScheduleListParams = {}): Promise<ScheduleListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/schedules?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_schedule(data: ScheduleCreate): Promise<Schedule> {
  const res = await fetch(`${API_BASE}/schedules`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_schedule(schedule_id: string): Promise<Schedule> {
  const res = await fetch(`${API_BASE}/schedules/${schedule_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_schedule(schedule_id: string, data: ScheduleUpdate): Promise<Schedule> {
  const res = await fetch(`${API_BASE}/schedules/${schedule_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_schedule(schedule_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/schedules/${schedule_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance_sessions(params: AttendanceSessionListParams = {}): Promise<AttendanceSessionListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/attendance-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_session(data: AttendanceSessionCreate): Promise<AttendanceSession> {
  const res = await fetch(`${API_BASE}/attendance-sessions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_session(session_id: string): Promise<AttendanceSession> {
  const res = await fetch(`${API_BASE}/attendance-sessions/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_session(session_id: string, data: AttendanceSessionUpdate): Promise<AttendanceSession> {
  const res = await fetch(`${API_BASE}/attendance-sessions/${session_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function start_attendance_session(session_id: string): Promise<AttendanceSession> {
  const res = await fetch(`${API_BASE}/attendance-sessions/${session_id}/start`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function end_attendance_session(session_id: string): Promise<AttendanceSession> {
  const res = await fetch(`${API_BASE}/attendance-sessions/${session_id}/end`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_session_qr_code(session_id: string): Promise<QRCodeResponse> {
  const res = await fetch(`${API_BASE}/attendance-sessions/${session_id}/qr-code`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/attendance-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceRecordCreate): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance-records`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(record_id: string): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(record_id: string, data: AttendanceRecordUpdate): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance-records/${record_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_create_attendance_records(data: BulkAttendanceRecordCreate): Promise<BulkAttendanceResult> {
  const res = await fetch(`${API_BASE}/attendance-records/bulk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_in_via_qr(data: QRCheckIn): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance-records/check-in/qr`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function check_in_via_biometric(data: BiometricCheckIn): Promise<AttendanceRecord> {
  const res = await fetch(`${API_BASE}/attendance-records/check-in/biometric`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_leave_requests(params: LeaveRequestListParams = {}): Promise<LeaveRequestListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/leave-requests?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_leave_request(data: LeaveRequestCreate): Promise<LeaveRequest> {
  const res = await fetch(`${API_BASE}/leave-requests`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_leave_request(request_id: string): Promise<LeaveRequest> {
  const res = await fetch(`${API_BASE}/leave-requests/${request_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_leave_request(request_id: string, data: LeaveRequestUpdate): Promise<LeaveRequest> {
  const res = await fetch(`${API_BASE}/leave-requests/${request_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_leave_request(request_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/leave-requests/${request_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function approve_leave_request(request_id: string, data?: LeaveApproval): Promise<LeaveRequest> {
  const res = await fetch(`${API_BASE}/leave-requests/${request_id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function reject_leave_request(request_id: string, data: LeaveRejection): Promise<LeaveRequest> {
  const res = await fetch(`${API_BASE}/leave-requests/${request_id}/reject`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreate): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(department_id: string): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments/${department_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(department_id: string, data: DepartmentUpdate): Promise<Department> {
  const res = await fetch(`${API_BASE}/departments/${department_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(department_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/departments/${department_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_rooms(params: RoomListParams = {}): Promise<RoomListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/rooms?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_room(data: RoomCreate): Promise<Room> {
  const res = await fetch(`${API_BASE}/rooms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_room(room_id: string): Promise<Room> {
  const res = await fetch(`${API_BASE}/rooms/${room_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_room(room_id: string, data: RoomUpdate): Promise<Room> {
  const res = await fetch(`${API_BASE}/rooms/${room_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_room(room_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/rooms/${room_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_reports(params: ReportListParams = {}): Promise<ReportListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/reports?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_report(data: ReportCreate): Promise<Report> {
  const res = await fetch(`${API_BASE}/reports`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_report(report_id: string): Promise<Report> {
  const res = await fetch(`${API_BASE}/reports/${report_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_report(report_id: string, data: ReportUpdate): Promise<Report> {
  const res = await fetch(`${API_BASE}/reports/${report_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_report(report_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/reports/${report_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function run_report(report_id: string, data?: ReportRunParameters): Promise<ReportResult> {
  const res = await fetch(`${API_BASE}/reports/${report_id}/run`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data || {}) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_report(report_id: string, format: 'pdf' | 'csv' | 'xlsx'): Promise<ExportResponse> {
  const res = await fetch(`${API_BASE}/reports/${report_id}/export?format=${format}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_dashboard_overview(params: { role?: string; date_from?: string; date_to?: string } = {}): Promise<DashboardOverview> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/dashboard/overview?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_trends(params: { period?: string; date_from?: string; date_to?: string; batch_id?: string; course_id?: string } = {}): Promise<AttendanceTrends> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/dashboard/attendance-trends?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_real_time_stats(): Promise<RealTimeStats> {
  const res = await fetch(`${API_BASE}/dashboard/real-time`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_dashboard_alerts(params: AlertListParams = {}): Promise<AlertListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/dashboard/alerts?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function acknowledge_alert(alert_id: string): Promise<Alert> {
  const res = await fetch(`${API_BASE}/dashboard/alerts/${alert_id}/acknowledge`, { method: 'POST' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_notifications(params: NotificationListParams = {}): Promise<NotificationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/notifications?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_notification(data: NotificationCreate): Promise<Notification> {
  const res = await fetch(`${API_BASE}/notifications`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_notification(notification_id: string): Promise<Notification> {
  const res = await fetch(`${API_BASE}/notifications/${notification_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function send_bulk_notifications(data: BulkNotificationCreate): Promise<BulkNotificationResult> {
  const res = await fetch(`${API_BASE}/notifications/bulk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreate): Promise<Enrollment> {
  const res = await fetch(`${API_BASE}/enrollments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<Enrollment> {
  const res = await fetch(`${API_BASE}/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdate): Promise<Enrollment> {
  const res = await fetch(`${API_BASE}/enrollments/${enrollment_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function bulk_create_enrollments(data: BulkEnrollmentCreate): Promise<BulkEnrollmentResult> {
  const res = await fetch(`${API_BASE}/enrollments/bulk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_users(params: UserListParams = {}): Promise<UserListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/users?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_user(data: UserCreate): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_user(user_id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_user(user_id: string, data: UserUpdate): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_settings(): Promise<SystemSettings> {
  const res = await fetch(`${API_BASE}/settings`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_settings(data: SystemSettingsUpdate): Promise<SystemSettings> {
  const res = await fetch(`${API_BASE}/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${API_BASE}/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}