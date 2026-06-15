import type {
  StudentListParams, StudentListResponse, StudentResponse, StudentCreateRequest, StudentUpdateRequest,
  ImportResultResponse, StudentHistoryListResponse,
  DepartmentListParams, DepartmentListResponse, DepartmentResponse, DepartmentCreateRequest, DepartmentUpdateRequest,
  ProgramListParams, ProgramListResponse, ProgramResponse, ProgramCreateRequest, ProgramUpdateRequest,
  CourseListParams, CourseListResponse, CourseResponse, CourseCreateRequest, CourseUpdateRequest,
  TermListParams, TermListResponse, TermResponse, TermCreateRequest, TermUpdateRequest,
  CourseSectionListParams, CourseSectionListResponse, CourseSectionResponse, CourseSectionCreateRequest, CourseSectionUpdateRequest,
  SectionRosterResponse,
  EnrollmentListParams, EnrollmentListResponse, EnrollmentResponse, EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentStatusUpdateRequest,
  BulkEnrollmentRequest, BulkEnrollmentResponse,
  HoldListParams, HoldListResponse, HoldResponse, HoldCreateRequest, HoldUpdateRequest, HoldReleaseRequest,
  RegistrationListParams, RegistrationListResponse, RegistrationResponse, RegistrationCreateRequest, RegistrationUpdateRequest,
  RegistrationValidateRequest, RegistrationValidationResponse, DropRegistrationRequest,
  ShoppingCartResponse, CartItemCreateRequest, CartItemResponse, CartCheckoutRequest, CartCheckoutResponse,
  AttendanceSessionListParams, AttendanceSessionListResponse, AttendanceSessionResponse, AttendanceSessionCreateRequest, AttendanceSessionUpdateRequest,
  AttendanceRecordListParams, AttendanceRecordListResponse, AttendanceRecordResponse, AttendanceRecordCreateRequest, AttendanceRecordUpdateRequest,
  BulkAttendanceRecordRequest, BulkAttendanceRecordResponse,
  InstructorListParams, InstructorListResponse, InstructorResponse, InstructorCreateRequest, InstructorUpdateRequest,
  UserListParams, UserListResponse, UserResponse, UserCreateRequest, UserUpdateRequest,
  DashboardStatsResponse, AttendanceSummaryReportResponse, EnrollmentSummaryReportResponse, RegistrationSummaryReportResponse,
  ReportExportRequest, ReportExportResponse,
  AuditLogListParams, AuditLogListResponse,
  LmsSyncStatusResponse, LmsSyncTriggerRequest, LmsSyncJobResponse, LmsSyncJobListParams, LmsSyncJobListResponse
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
export async function health_check(): Promise<{ status: string; timestamp: string }> {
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
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function import_students(file: File, validate_only = false): Promise<ImportResultResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('validate_only', String(validate_only));
  const res = await fetch(`${BASE}/api/v1/students/import`, { method: 'POST', body: formData });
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
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_student(student_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/students/${student_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_student_history(student_id: string, params: { page?: number; page_size?: number } = {}): Promise<StudentHistoryListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/students/${student_id}/history?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_departments(params: DepartmentListParams = {}): Promise<DepartmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/departments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_department(data: DepartmentCreateRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_department(department_id: string): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_department(department_id: string, data: DepartmentUpdateRequest): Promise<DepartmentResponse> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_department(department_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/departments/${department_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_programs(params: ProgramListParams = {}): Promise<ProgramListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/programs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_program(data: ProgramCreateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_program(program_id: string): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${program_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_program(program_id: string, data: ProgramUpdateRequest): Promise<ProgramResponse> {
  const res = await fetch(`${BASE}/api/v1/programs/${program_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_program(program_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/programs/${program_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_courses(params: CourseListParams = {}): Promise<CourseListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/courses?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course(data: CourseCreateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course(course_id: string): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course(course_id: string, data: CourseUpdateRequest): Promise<CourseResponse> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course(course_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/courses/${course_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_terms(params: TermListParams = {}): Promise<TermListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/terms?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_term(data: TermCreateRequest): Promise<TermResponse> {
  const res = await fetch(`${BASE}/api/v1/terms`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_term(term_id: string): Promise<TermResponse> {
  const res = await fetch(`${BASE}/api/v1/terms/${term_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_term(term_id: string, data: TermUpdateRequest): Promise<TermResponse> {
  const res = await fetch(`${BASE}/api/v1/terms/${term_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_term(term_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/terms/${term_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_course_sections(params: CourseSectionListParams = {}): Promise<CourseSectionListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/course-sections?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_course_section(data: CourseSectionCreateRequest): Promise<CourseSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/course-sections`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_course_section(section_id: string): Promise<CourseSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/course-sections/${section_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_course_section(section_id: string, data: CourseSectionUpdateRequest): Promise<CourseSectionResponse> {
  const res = await fetch(`${BASE}/api/v1/course-sections/${section_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_course_section(section_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/course-sections/${section_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_section_roster(section_id: string, params: { status?: string; page?: number; page_size?: number } = {}): Promise<SectionRosterResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/course-sections/${section_id}/roster?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_enrollments(params: EnrollmentListParams = {}): Promise<EnrollmentListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/enrollments?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_enrollment(data: EnrollmentCreateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_create_enrollments(data: BulkEnrollmentRequest): Promise<BulkEnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/bulk`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment(enrollment_id: string): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_enrollment(enrollment_id: string, data: EnrollmentUpdateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_enrollment(enrollment_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function update_enrollment_status(enrollment_id: string, data: EnrollmentStatusUpdateRequest): Promise<EnrollmentResponse> {
  const res = await fetch(`${BASE}/api/v1/enrollments/${enrollment_id}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_holds(params: HoldListParams = {}): Promise<HoldListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/holds?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_hold(data: HoldCreateRequest): Promise<HoldResponse> {
  const res = await fetch(`${BASE}/api/v1/holds`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_hold(hold_id: string): Promise<HoldResponse> {
  const res = await fetch(`${BASE}/api/v1/holds/${hold_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_hold(hold_id: string, data: HoldUpdateRequest): Promise<HoldResponse> {
  const res = await fetch(`${BASE}/api/v1/holds/${hold_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_hold(hold_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/holds/${hold_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function release_hold(hold_id: string, data: HoldReleaseRequest): Promise<HoldResponse> {
  const res = await fetch(`${BASE}/api/v1/holds/${hold_id}/release`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_registrations(params: RegistrationListParams = {}): Promise<RegistrationListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/registrations?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_registration(data: RegistrationCreateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function validate_registration(data: RegistrationValidateRequest): Promise<RegistrationValidationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/validate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_registration(registration_id: string): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_registration(registration_id: string, data: RegistrationUpdateRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_registration(registration_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function drop_registration(registration_id: string, data: DropRegistrationRequest): Promise<RegistrationResponse> {
  const res = await fetch(`${BASE}/api/v1/registrations/${registration_id}/drop`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_shopping_cart(student_id: string, term_id: string): Promise<ShoppingCartResponse> {
  const q = buildParams({ student_id, term_id });
  const res = await fetch(`${BASE}/api/v1/shopping-cart?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function add_to_cart(data: CartItemCreateRequest): Promise<CartItemResponse> {
  const res = await fetch(`${BASE}/api/v1/shopping-cart/items`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function remove_from_cart(item_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/shopping-cart/items/${item_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function checkout_cart(data: CartCheckoutRequest): Promise<CartCheckoutResponse> {
  const res = await fetch(`${BASE}/api/v1/shopping-cart/checkout`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_attendance_sessions(params: AttendanceSessionListParams = {}): Promise<AttendanceSessionListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/attendance-sessions?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_session(data: AttendanceSessionCreateRequest): Promise<AttendanceSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-sessions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_session(session_id: string): Promise<AttendanceSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-sessions/${session_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_session(session_id: string, data: AttendanceSessionUpdateRequest): Promise<AttendanceSessionResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-sessions/${session_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_session(session_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance-sessions/${session_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_attendance_records(params: AttendanceRecordListParams = {}): Promise<AttendanceRecordListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/attendance-records?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_attendance_record(data: AttendanceRecordCreateRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-records`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function bulk_create_attendance_records(data: BulkAttendanceRecordRequest): Promise<BulkAttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-records/bulk`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_record(record_id: string): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-records/${record_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_attendance_record(record_id: string, data: AttendanceRecordUpdateRequest): Promise<AttendanceRecordResponse> {
  const res = await fetch(`${BASE}/api/v1/attendance-records/${record_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_attendance_record(record_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/attendance-records/${record_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function list_instructors(params: InstructorListParams = {}): Promise<InstructorListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/instructors?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function create_instructor(data: InstructorCreateRequest): Promise<InstructorResponse> {
  const res = await fetch(`${BASE}/api/v1/instructors`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_instructor(instructor_id: string): Promise<InstructorResponse> {
  const res = await fetch(`${BASE}/api/v1/instructors/${instructor_id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function update_instructor(instructor_id: string, data: InstructorUpdateRequest): Promise<InstructorResponse> {
  const res = await fetch(`${BASE}/api/v1/instructors/${instructor_id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_instructor(instructor_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/instructors/${instructor_id}`, { method: 'DELETE' });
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
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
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
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function delete_user(user_id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/v1/users/${user_id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await res.text());
}
export async function get_dashboard_stats(term_id?: string): Promise<DashboardStatsResponse> {
  const q = buildParams({ term_id });
  const res = await fetch(`${BASE}/api/v1/dashboard/stats?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_attendance_summary_report(params: {
  section_id?: string; student_id?: string; term_id?: string;
  date_from?: string; date_to?: string; group_by?: string;
} = {}): Promise<AttendanceSummaryReportResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/attendance-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_enrollment_summary_report(params: {
  term_id?: string; program_id?: string; department_id?: string; group_by?: string;
} = {}): Promise<EnrollmentSummaryReportResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/enrollment-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_registration_summary_report(params: {
  term_id?: string; department_id?: string; course_id?: string; group_by?: string;
} = {}): Promise<RegistrationSummaryReportResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/reports/registration-summary?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function export_report(data: ReportExportRequest): Promise<ReportExportResponse> {
  const res = await fetch(`${BASE}/api/v1/reports/export`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_audit_logs(params: AuditLogListParams = {}): Promise<AuditLogListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/audit-logs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function get_lms_sync_status(): Promise<LmsSyncStatusResponse> {
  const res = await fetch(`${BASE}/api/v1/lms-sync/status`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function trigger_lms_sync(data: LmsSyncTriggerRequest): Promise<LmsSyncJobResponse> {
  const res = await fetch(`${BASE}/api/v1/lms-sync/trigger`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
export async function list_lms_sync_jobs(params: LmsSyncJobListParams = {}): Promise<LmsSyncJobListResponse> {
  const q = buildParams(params as Record<string, unknown>);
  const res = await fetch(`${BASE}/api/v1/lms-sync/jobs?${q}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}