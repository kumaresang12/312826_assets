export const STUDENT_STATUS_OPTIONS = ['active', 'inactive', 'graduated', 'suspended'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];
export const COURSE_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type CourseStatus = typeof COURSE_STATUS_OPTIONS[number];
export const ATTENDANCE_STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];
export const ATTENDANCE_METHOD_OPTIONS = ['biometric', 'qr_code', 'manual'] as const;
export type AttendanceMethod = typeof ATTENDANCE_METHOD_OPTIONS[number];
export const LEAVE_TYPE_OPTIONS = ['sick', 'personal', 'family_emergency', 'other'] as const;
export type LeaveType = typeof LEAVE_TYPE_OPTIONS[number];
export const LEAVE_STATUS_OPTIONS = ['pending', 'approved', 'rejected'] as const;
export type LeaveStatus = typeof LEAVE_STATUS_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export const GRANULARITY_OPTIONS = ['daily', 'weekly', 'monthly'] as const;
export type Granularity = typeof GRANULARITY_OPTIONS[number];
export const REPORT_FORMAT_OPTIONS = ['json', 'csv'] as const;
export type ReportFormat = typeof REPORT_FORMAT_OPTIONS[number];
export interface StudentResponse {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  program: string;
  enrollment_date?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status: StudentStatus;
  attendance_rate?: number;
  created_at: string;
  updated_at: string;
}
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  program: string;
  enrollment_date?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: StudentStatus;
}
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  program?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  status?: StudentStatus;
}
export interface StudentListParams {
  search?: string;
  status?: StudentStatus;
  program?: string;
  sort_by?: 'name' | 'student_number' | 'enrollment_date' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface StudentListResponse {
  items: StudentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CourseResponse {
  id: string;
  name: string;
  course_code: string;
  description?: string;
  instructor_name?: string;
  start_date: string;
  end_date: string;
  schedule?: string;
  room?: string;
  capacity?: number;
  enrolled_count?: number;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}
export interface CourseCreate {
  name: string;
  course_code: string;
  description?: string;
  instructor_name?: string;
  start_date: string;
  end_date: string;
  schedule?: string;
  room?: string;
  capacity?: number;
  status?: CourseStatus;
}
export interface CourseUpdate {
  name?: string;
  description?: string;
  instructor_name?: string;
  start_date?: string;
  end_date?: string;
  schedule?: string;
  room?: string;
  capacity?: number;
  status?: CourseStatus;
}
export interface CourseListParams {
  search?: string;
  status?: CourseStatus;
  instructor_id?: string;
  sort_by?: 'name' | 'course_code' | 'start_date' | 'created_at';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface CourseListResponse {
  items: CourseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface AttendanceResponse {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  course_id: string;
  course_name: string;
  course_code: string;
  status: AttendanceStatus;
  method: AttendanceMethod;
  notes?: string;
  recorded_at: string;
  created_at: string;
  updated_at: string;
}
export interface AttendanceCreate {
  student_id: string;
  course_id: string;
  status: AttendanceStatus;
  method: AttendanceMethod;
  notes?: string;
  recorded_at?: string;
}
export interface AttendanceUpdate {
  status?: AttendanceStatus;
  notes?: string;
}
export interface AttendanceListParams {
  student_id?: string;
  course_id?: string;
  status?: AttendanceStatus;
  method?: AttendanceMethod;
  date_from?: string;
  date_to?: string;
  sort_by?: 'recorded_at' | 'student_name' | 'course_name';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface AttendanceListResponse {
  items: AttendanceResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BulkAttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}
export interface BulkAttendanceCreate {
  course_id: string;
  records: BulkAttendanceRecord[];
  method?: AttendanceMethod;
}
export interface BulkAttendanceResponse {
  created_count: number;
  records: AttendanceResponse[];
}
export interface LeaveRequestResponse {
  id: string;
  request_number: string;
  student_id: string;
  student_name: string;
  student_number: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  duration_days: number;
  reason: string;
  supporting_document_url?: string;
  status: LeaveStatus;
  reviewer_notes?: string;
  reviewed_at?: string;
  created_at: string;
  updated_at: string;
}
export interface LeaveRequestCreate {
  student_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url?: string;
}
export interface LeaveRequestUpdate {
  leave_type?: LeaveType;
  start_date?: string;
  end_date?: string;
  reason?: string;
  supporting_document_url?: string;
}
export interface LeaveRequestListParams {
  student_id?: string;
  status?: LeaveStatus;
  leave_type?: LeaveType;
  date_from?: string;
  date_to?: string;
  sort_by?: 'start_date' | 'created_at' | 'status';
  order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface LeaveRequestListResponse {
  items: LeaveRequestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ApproveLeaveRequest {
  reviewer_notes?: string;
}
export interface RejectLeaveRequest {
  rejection_reason: string;
}
export interface DashboardStats {
  total_students: number;
  active_students: number;
  total_courses: number;
  active_courses: number;
  today_attendance_count: number;
  today_attendance_rate: number;
  pending_leave_requests: number;
  weekly_attendance_rate: number;
  monthly_attendance_rate: number;
  attendance_by_status: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
}
export interface AttendanceTrendDataPoint {
  date: string;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
}
export interface AttendanceTrendResponse {
  data_points: AttendanceTrendDataPoint[];
}
export interface AttendanceTrendParams {
  date_from: string;
  date_to: string;
  course_id?: string;
  granularity?: Granularity;
}
export interface DashboardStatsParams {
  date_from?: string;
  date_to?: string;
  course_id?: string;
}
export interface AttendanceReportParams {
  date_from: string;
  date_to: string;
  course_id?: string;
  student_id?: string;
  format?: ReportFormat;
}
export interface AttendanceReportSummary {
  total_records: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  overall_attendance_rate: number;
}
export interface AttendanceReport {
  report_period: {
    from: string;
    to: string;
  };
  summary: AttendanceReportSummary;
  records: AttendanceResponse[];
}