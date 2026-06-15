export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended', 'withdrawn'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const GENDER_OPTIONS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;
export type Gender = typeof GENDER_OPTIONS[number];
export const DEGREE_TYPE_OPTIONS = ['certificate', 'associate', 'bachelor', 'master', 'doctorate'] as const;
export type DegreeType = typeof DEGREE_TYPE_OPTIONS[number];
export const COURSE_LEVEL_OPTIONS = ['100', '200', '300', '400', '500', '600', '700', '800'] as const;
export type CourseLevel = typeof COURSE_LEVEL_OPTIONS[number];
export const TERM_TYPE_OPTIONS = ['fall', 'spring', 'summer', 'winter'] as const;
export type TermType = typeof TERM_TYPE_OPTIONS[number];
export const SECTION_STATUS_OPTIONS = ['scheduled', 'open', 'closed', 'cancelled'] as const;
export type SectionStatus = typeof SECTION_STATUS_OPTIONS[number];
export const DAY_OF_WEEK_OPTIONS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type DayOfWeek = typeof DAY_OF_WEEK_OPTIONS[number];
export const DELIVERY_MODE_OPTIONS = ['in_person', 'online', 'hybrid'] as const;
export type DeliveryMode = typeof DELIVERY_MODE_OPTIONS[number];
export const ENROLLMENT_STATUS_OPTIONS = ['application_review', 'admitted', 'confirmed', 'registered', 'active', 'on_leave', 'withdrawn', 'graduated'] as const;
export type EnrollmentStatus = typeof ENROLLMENT_STATUS_OPTIONS[number];
export const ENROLLMENT_TYPE_OPTIONS = ['full_time', 'part_time', 'audit'] as const;
export type EnrollmentType = typeof ENROLLMENT_TYPE_OPTIONS[number];
export const HOLD_TYPE_OPTIONS = ['financial', 'academic', 'administrative', 'disciplinary'] as const;
export type HoldType = typeof HOLD_TYPE_OPTIONS[number];
export const HOLD_STATUS_OPTIONS = ['active', 'released', 'expired'] as const;
export type HoldStatus = typeof HOLD_STATUS_OPTIONS[number];
export const REGISTRATION_STATUS_OPTIONS = ['enrolled', 'waitlisted', 'dropped', 'withdrawn', 'completed'] as const;
export type RegistrationStatus = typeof REGISTRATION_STATUS_OPTIONS[number];
export const REGISTRATION_TYPE_OPTIONS = ['credit', 'audit'] as const;
export type RegistrationType = typeof REGISTRATION_TYPE_OPTIONS[number];
export const SESSION_TYPE_OPTIONS = ['lecture', 'lab', 'discussion', 'exam', 'other'] as const;
export type SessionType = typeof SESSION_TYPE_OPTIONS[number];
export const SESSION_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'cancelled'] as const;
export type SessionStatus = typeof SESSION_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'excused', 'late', 'early_departure'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const INSTRUCTOR_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type InstructorStatus = typeof INSTRUCTOR_STATUS_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['system_admin', 'department_admin', 'faculty', 'student'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const USER_STATUS_OPTIONS = ['active', 'inactive', 'locked'] as const;
export type UserStatus = typeof USER_STATUS_OPTIONS[number];
export const AUDIT_ACTION_OPTIONS = ['create', 'update', 'delete', 'status_change'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];
export const SYNC_TYPE_OPTIONS = ['courses', 'enrollments', 'students', 'full'] as const;
export type SyncType = typeof SYNC_TYPE_OPTIONS[number];
export const SYNC_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'failed'] as const;
export type SyncStatus = typeof SYNC_STATUS_OPTIONS[number];
export const REPORT_TYPE_OPTIONS = ['attendance_summary', 'enrollment_summary', 'registration_summary', 'student_list', 'section_roster'] as const;
export type ReportType = typeof REPORT_TYPE_OPTIONS[number];
export const EXPORT_FORMAT_OPTIONS = ['csv', 'xlsx', 'pdf'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string;
  gender: Gender;
  status: StudentStatus;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  country: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  program_id: string | null;
  program_name: string | null;
  department_id: string | null;
  department_name: string | null;
  created_at: string;
  updated_at: string;
}
export interface StudentCreateRequest {
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  gender: Gender;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  program_id?: string;
  department_id?: string;
}
export interface StudentUpdateRequest {
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  gender?: Gender;
  status?: StudentStatus;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  program_id?: string;
  department_id?: string;
}
export interface StudentListResponse {
  items: StudentResponse[];
  meta: PaginationMeta;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program_id?: string;
  department_id?: string;
  enrollment_year?: number;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ImportResultResponse {
  total_rows: number;
  successful: number;
  failed: number;
  errors: { row: number; field: string; message: string }[];
}
export interface StudentHistoryListResponse {
  items: {
    id: string;
    student_id: string;
    version: number;
    changes: Record<string, unknown>;
    changed_by: string;
    changed_at: string;
  }[];
  meta: PaginationMeta;
}
export interface DepartmentResponse {
  id: string;
  name: string;
  code: string;
  description: string | null;
  head_name: string | null;
  email: string | null;
  phone: string | null;
  is_active: boolean;
  student_count: number;
  instructor_count: number;
  course_count: number;
  created_at: string;
  updated_at: string;
}
export interface DepartmentCreateRequest {
  name: string;
  code: string;
  description?: string;
  head_name?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
}
export interface DepartmentUpdateRequest {
  name?: string;
  code?: string;
  description?: string;
  head_name?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
}
export interface DepartmentListResponse {
  items: DepartmentResponse[];
  meta: PaginationMeta;
}
export interface DepartmentListParams {
  search?: string;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProgramResponse {
  id: string;
  name: string;
  code: string;
  department_id: string;
  department_name: string;
  degree_type: DegreeType;
  description: string | null;
  total_credits: number;
  duration_years: number | null;
  is_active: boolean;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProgramCreateRequest {
  name: string;
  code: string;
  department_id: string;
  degree_type: DegreeType;
  description?: string;
  total_credits: number;
  duration_years?: number;
  is_active?: boolean;
}
export interface ProgramUpdateRequest {
  name?: string;
  code?: string;
  department_id?: string;
  degree_type?: DegreeType;
  description?: string;
  total_credits?: number;
  duration_years?: number;
  is_active?: boolean;
}
export interface ProgramListResponse {
  items: ProgramResponse[];
  meta: PaginationMeta;
}
export interface ProgramListParams {
  search?: string;
  department_id?: string;
  degree_type?: DegreeType;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CourseResponse {
  id: string;
  code: string;
  title: string;
  description: string | null;
  department_id: string;
  department_name: string;
  credit_hours: number;
  level: string | null;
  lecture_hours: number | null;
  lab_hours: number | null;
  prerequisites: { id: string; code: string; title: string }[];
  corequisites: { id: string; code: string; title: string }[];
  is_active: boolean;
  section_count: number;
  created_at: string;
  updated_at: string;
}
export interface CourseCreateRequest {
  code: string;
  title: string;
  description?: string;
  department_id: string;
  credit_hours: number;
  level?: CourseLevel;
  lecture_hours?: number;
  lab_hours?: number;
  prerequisite_ids?: string[];
  corequisite_ids?: string[];
  is_active?: boolean;
}
export interface CourseUpdateRequest {
  code?: string;
  title?: string;
  description?: string;
  department_id?: string;
  credit_hours?: number;
  level?: CourseLevel;
  lecture_hours?: number;
  lab_hours?: number;
  prerequisite_ids?: string[];
  corequisite_ids?: string[];
  is_active?: boolean;
}
export interface CourseListResponse {
  items: CourseResponse[];
  meta: PaginationMeta;
}
export interface CourseListParams {
  search?: string;
  department_id?: string;
  program_id?: string;
  level?: CourseLevel;
  credit_hours_min?: number;
  credit_hours_max?: number;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TermResponse {
  id: string;
  name: string;
  academic_year: string;
  term_type: TermType;
  start_date: string;
  end_date: string;
  registration_start: string | null;
  registration_end: string | null;
  late_registration_end: string | null;
  drop_deadline: string | null;
  withdrawal_deadline: string | null;
  is_active: boolean;
  registration_phase: 'closed' | 'early' | 'open' | 'late';
  section_count: number;
  enrollment_count: number;
  created_at: string;
  updated_at: string;
}
export interface TermCreateRequest {
  name: string;
  academic_year: string;
  term_type: TermType;
  start_date: string;
  end_date: string;
  registration_start?: string;
  registration_end?: string;
  late_registration_end?: string;
  drop_deadline?: string;
  withdrawal_deadline?: string;
  is_active?: boolean;
}
export interface TermUpdateRequest {
  name?: string;
  academic_year?: string;
  term_type?: TermType;
  start_date?: string;
  end_date?: string;
  registration_start?: string;
  registration_end?: string;
  late_registration_end?: string;
  drop_deadline?: string;
  withdrawal_deadline?: string;
  is_active?: boolean;
}
export interface TermListResponse {
  items: TermResponse[];
  meta: PaginationMeta;
}
export interface TermListParams {
  academic_year?: string;
  term_type?: TermType;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface Schedule {
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
}
export interface CourseSectionResponse {
  id: string;
  course_id: string;
  course_code: string;
  course_title: string;
  term_id: string;
  term_name: string;
  section_number: string;
  instructor_id: string | null;
  instructor_name: string | null;
  capacity: number;
  enrolled_count: number;
  waitlist_capacity: number;
  waitlist_count: number;
  available_seats: number;
  location: string | null;
  room_number: string | null;
  schedule: Schedule[];
  delivery_mode: DeliveryMode;
  status: SectionStatus;
  credit_hours: number;
  created_at: string;
  updated_at: string;
}
export interface CourseSectionCreateRequest {
  course_id: string;
  term_id: string;
  section_number: string;
  instructor_id?: string;
  capacity: number;
  waitlist_capacity?: number;
  location?: string;
  room_number?: string;
  schedule?: Schedule[];
  delivery_mode?: DeliveryMode;
  status?: SectionStatus;
}
export interface CourseSectionUpdateRequest {
  section_number?: string;
  instructor_id?: string;
  capacity?: number;
  waitlist_capacity?: number;
  location?: string;
  room_number?: string;
  schedule?: Schedule[];
  delivery_mode?: DeliveryMode;
  status?: SectionStatus;
}
export interface CourseSectionListResponse {
  items: CourseSectionResponse[];
  meta: PaginationMeta;
}
export interface CourseSectionListParams {
  course_id?: string;
  term_id?: string;
  instructor_id?: string;
  status?: SectionStatus;
  has_availability?: boolean;
  day_of_week?: DayOfWeek;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface SectionRosterResponse {
  section_id: string;
  course_code: string;
  course_title: string;
  section_number: string;
  students: {
    registration_id: string;
    student_id: string;
    student_number: string;
    first_name: string;
    last_name: string;
    email: string;
    status: 'enrolled' | 'waitlisted' | 'dropped';
    registration_date: string;
    waitlist_position: number | null;
  }[];
  meta: PaginationMeta;
}
export interface EnrollmentResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  program_id: string;
  program_name: string;
  term_id: string;
  term_name: string;
  status: EnrollmentStatus;
  enrollment_type: EnrollmentType;
  enrollment_date: string;
  expected_graduation: string | null;
  actual_graduation: string | null;
  advisor_id: string | null;
  advisor_name: string | null;
  gpa: number | null;
  credits_completed: number;
  credits_in_progress: number;
  has_active_holds: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface EnrollmentCreateRequest {
  student_id: string;
  program_id: string;
  term_id: string;
  enrollment_type: EnrollmentType;
  expected_graduation?: string;
  advisor_id?: string;
  notes?: string;
}
export interface EnrollmentUpdateRequest {
  enrollment_type?: EnrollmentType;
  expected_graduation?: string;
  advisor_id?: string;
  notes?: string;
}
export interface EnrollmentStatusUpdateRequest {
  status: EnrollmentStatus;
  reason?: string;
}
export interface EnrollmentListResponse {
  items: EnrollmentResponse[];
  meta: PaginationMeta;
}
export interface EnrollmentListParams {
  student_id?: string;
  program_id?: string;
  term_id?: string;
  status?: EnrollmentStatus;
  enrollment_type?: EnrollmentType;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface BulkEnrollmentRequest {
  enrollments: EnrollmentCreateRequest[];
}
export interface BulkEnrollmentResponse {
  total: number;
  successful: number;
  failed: number;
  results: {
    index: number;
    success: boolean;
    enrollment_id: string | null;
    error: string | null;
  }[];
}
export interface HoldResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  hold_type: HoldType;
  status: HoldStatus;
  reason: string;
  description: string | null;
  blocks_registration: boolean;
  blocks_grades: boolean;
  blocks_transcript: boolean;
  expiry_date: string | null;
  release_date: string | null;
  release_reason: string | null;
  released_by: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}
export interface HoldCreateRequest {
  student_id: string;
  hold_type: HoldType;
  reason: string;
  description?: string;
  blocks_registration?: boolean;
  blocks_grades?: boolean;
  blocks_transcript?: boolean;
  expiry_date?: string;
}
export interface HoldUpdateRequest {
  reason?: string;
  description?: string;
  blocks_registration?: boolean;
  blocks_grades?: boolean;
  blocks_transcript?: boolean;
  expiry_date?: string;
}
export interface HoldReleaseRequest {
  release_reason: string;
}
export interface HoldListResponse {
  items: HoldResponse[];
  meta: PaginationMeta;
}
export interface HoldListParams {
  student_id?: string;
  hold_type?: HoldType;
  status?: HoldStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RegistrationResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  section_id: string;
  course_code: string;
  course_title: string;
  section_number: string;
  term_id: string;
  term_name: string;
  status: RegistrationStatus;
  registration_type: RegistrationType;
  registration_date: string;
  waitlist_position: number | null;
  credit_hours: number;
  grade: string | null;
  grade_points: number | null;
  drop_date: string | null;
  drop_reason: string | null;
  created_at: string;
  updated_at: string;
}
export interface RegistrationCreateRequest {
  student_id: string;
  section_id: string;
  registration_type?: RegistrationType;
  override_prerequisites?: boolean;
  override_capacity?: boolean;
  override_reason?: string;
}
export interface RegistrationUpdateRequest {
  registration_type?: RegistrationType;
  grade?: string;
  grade_points?: number;
}
export interface RegistrationValidateRequest {
  student_id: string;
  section_id: string;
}
export interface RegistrationValidationResponse {
  is_valid: boolean;
  can_register: boolean;
  can_waitlist: boolean;
  warnings: { code: string; message: string }[];
  errors: { code: string; message: string }[];
  schedule_conflicts: {
    conflicting_section_id: string;
    course_code: string;
    day: string;
    time_range: string;
  }[];
  missing_prerequisites: {
    course_id: string;
    course_code: string;
    course_title: string;
  }[];
}
export interface DropRegistrationRequest {
  reason: string;
}
export interface RegistrationListResponse {
  items: RegistrationResponse[];
  meta: PaginationMeta;
}
export interface RegistrationListParams {
  student_id?: string;
  section_id?: string;
  term_id?: string;
  status?: RegistrationStatus;
  grade?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface CartItemResponse {
  id: string;
  student_id: string;
  section_id: string;
  course_code: string;
  course_title: string;
  section_number: string;
  credit_hours: number;
  schedule: Schedule[];
  instructor_name: string | null;
  available_seats: number;
  validation_status: 'valid' | 'warning' | 'error';
  validation_messages: string[];
  created_at: string;
}
export interface CartItemCreateRequest {
  student_id: string;
  section_id: string;
  term_id: string;
}
export interface ShoppingCartResponse {
  student_id: string;
  term_id: string;
  term_name: string;
  items: CartItemResponse[];
  total_credits: number;
  has_conflicts: boolean;
  can_checkout: boolean;
}
export interface CartCheckoutRequest {
  student_id: string;
  term_id: string;
}
export interface CartCheckoutResponse {
  successful_registrations: RegistrationResponse[];
  failed_registrations: {
    section_id: string;
    course_code: string;
    error: string;
  }[];
  total_credits_registered: number;
}
export interface AttendanceSessionResponse {
  id: string;
  section_id: string;
  course_code: string;
  course_title: string;
  section_number: string;
  session_date: string;
  start_time: string;
  end_time: string;
  session_type: SessionType;
  status: SessionStatus;
  notes: string | null;
  total_enrolled: number;
  present_count: number;
  absent_count: number;
  excused_count: number;
  late_count: number;
  attendance_rate: number;
  created_at: string;
  updated_at: string;
}
export interface AttendanceSessionCreateRequest {
  section_id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  session_type?: SessionType;
  notes?: string;
}
export interface AttendanceSessionUpdateRequest {
  session_date?: string;
  start_time?: string;
  end_time?: string;
  session_type?: SessionType;
  status?: SessionStatus;
  notes?: string;
}
export interface AttendanceSessionListResponse {
  items: AttendanceSessionResponse[];
  meta: PaginationMeta;
}
export interface AttendanceSessionListParams {
  section_id?: string;
  instructor_id?: string;
  date_from?: string;
  date_to?: string;
  status?: SessionStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface AttendanceRecordResponse {
  id: string;
  session_id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  check_out_time: string | null;
  minutes_late: number | null;
  notes: string | null;
  recorded_by: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceRecordCreateRequest {
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  minutes_late?: number;
  notes?: string;
}
export interface AttendanceRecordUpdateRequest {
  status?: AttendanceStatus;
  check_in_time?: string;
  check_out_time?: string;
  minutes_late?: number;
  notes?: string;
}
export interface BulkAttendanceRecordRequest {
  session_id: string;
  records: {
    student_id: string;
    status: AttendanceStatus;
    check_in_time?: string;
    minutes_late?: number;
    notes?: string;
  }[];
}
export interface BulkAttendanceRecordResponse {
  session_id: string;
  total: number;
  successful: number;
  failed: number;
  results: {
    student_id: string;
    success: boolean;
    record_id: string | null;
    error: string | null;
  }[];
}
export interface AttendanceRecordListResponse {
  items: AttendanceRecordResponse[];
  meta: PaginationMeta;
}
export interface AttendanceRecordListParams {
  session_id?: string;
  student_id?: string;
  section_id?: string;
  status?: AttendanceStatus;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface InstructorResponse {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string | null;
  department_id: string;
  department_name: string;
  title: string | null;
  office_location: string | null;
  office_hours: string | null;
  bio: string | null;
  status: InstructorStatus;
  section_count: number;
  created_at: string;
  updated_at: string;
}
export interface InstructorCreateRequest {
  employee_id?: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  department_id: string;
  title?: string;
  office_location?: string;
  office_hours?: string;
  bio?: string;
  status?: InstructorStatus;
}
export interface InstructorUpdateRequest {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  department_id?: string;
  title?: string;
  office_location?: string;
  office_hours?: string;
  bio?: string;
  status?: InstructorStatus;
}
export interface InstructorListResponse {
  items: InstructorResponse[];
  meta: PaginationMeta;
}
export interface InstructorListParams {
  search?: string;
  department_id?: string;
  status?: InstructorStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  department_id: string | null;
  department_name: string | null;
  student_id: string | null;
  instructor_id: string | null;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  department_id?: string;
  student_id?: string;
  instructor_id?: string;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  status?: UserStatus;
  department_id?: string;
}
export interface UserListResponse {
  items: UserResponse[];
  meta: PaginationMeta;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  department_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_students: number;
  active_students: number;
  total_enrollments: number;
  active_enrollments: number;
  total_courses: number;
  active_sections: number;
  total_registrations: number;
  attendance_rate: number;
  students_with_holds: number;
  pending_enrollments: number;
  enrollment_by_status: { status: string; count: number }[];
  registration_trend: { date: string; count: number }[];
  attendance_by_day: { day: string; present: number; absent: number; rate: number }[];
}
export interface AttendanceSummaryReportResponse {
  period: { from: string; to: string };
  summary: {
    total_sessions: number;
    total_records: number;
    present_count: number;
    absent_count: number;
    excused_count: number;
    late_count: number;
    overall_rate: number;
  };
  data: {
    group_key: string;
    group_name: string;
    sessions: number;
    present: number;
    absent: number;
    excused: number;
    late: number;
    rate: number;
  }[];
}
export interface EnrollmentSummaryReportResponse {
  summary: {
    total_enrollments: number;
    active_enrollments: number;
    graduated: number;
    withdrawn: number;
  };
  data: {
    group_key: string;
    group_name: string;
    total: number;
    active: number;
    on_leave: number;
    withdrawn: number;
    graduated: number;
  }[];
}
export interface RegistrationSummaryReportResponse {
  summary: {
    total_registrations: number;
    enrolled: number;
    waitlisted: number;
    dropped: number;
    completed: number;
    total_credits: number;
  };
  data: {
    group_key: string;
    group_name: string;
    total: number;
    enrolled: number;
    waitlisted: number;
    dropped: number;
    capacity: number;
    fill_rate: number;
  }[];
}
export interface ReportExportRequest {
  report_type: ReportType;
  format: ExportFormat;
  filters?: Record<string, unknown>;
}
export interface ReportExportResponse {
  export_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  download_url: string | null;
  expires_at: string | null;
}
export interface AuditLogListResponse {
  items: {
    id: string;
    entity_type: string;
    entity_id: string;
    action: AuditAction;
    user_id: string;
    user_name: string;
    changes: Record<string, unknown>;
    ip_address: string | null;
    created_at: string;
  }[];
  meta: PaginationMeta;
}
export interface AuditLogListParams {
  entity_type?: string;
  entity_id?: string;
  user_id?: string;
  action?: AuditAction;
  date_from?: string;
  date_to?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface LmsSyncStatusResponse {
  is_connected: boolean;
  last_sync: string | null;
  next_scheduled_sync: string | null;
  sync_status: {
    courses: { last_sync: string | null; synced_count: number; error_count: number };
    enrollments: { last_sync: string | null; synced_count: number; error_count: number };
    students: { last_sync: string | null; synced_count: number; error_count: number };
  };
}
export interface LmsSyncTriggerRequest {
  sync_type: SyncType;
  force_full_sync?: boolean;
}
export interface LmsSyncJobResponse {
  id: string;
  sync_type: SyncType;
  status: SyncStatus;
  started_at: string | null;
  completed_at: string | null;
  records_processed: number;
  records_synced: number;
  records_failed: number;
  error_message: string | null;
  created_at: string;
}
export interface LmsSyncJobListResponse {
  items: LmsSyncJobResponse[];
  meta: PaginationMeta;
}
export interface LmsSyncJobListParams {
  sync_type?: SyncType;
  status?: SyncStatus;
  page?: number;
  page_size?: number;
}