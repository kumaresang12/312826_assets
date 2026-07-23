// ============== Enums ==============

export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';
export type UserStatus = 'active' | 'inactive';
export type StudentStatus = 'active' | 'inactive' | 'graduated';
export type Gender = 'male' | 'female' | 'other';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';
export type LeaveType = 'sick' | 'personal' | 'family' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type HolidayType = 'national' | 'regional' | 'school';
export type PeriodType = 'class' | 'break' | 'lunch';
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

// ============== Auth ==============

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user_id: string;
  role: UserRole;
  token: string;
  expires_at: string;
  name: string;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordResetConfirm {
  token: string;
  new_password: string;
}

export interface MessageResponse {
  message: string;
}

// ============== User ==============

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
  updated_at: string;
  student_id?: string;
  teacher_id?: string;
}

export interface UserCreate {
  email: string;
  name: string;
  role: UserRole;
  status?: UserStatus;
  password: string;
}

export interface UserUpdate {
  email?: string;
  name?: string;
  status?: UserStatus;
}

// ============== Student ==============

export interface Student {
  id: string;
  user_id: string;
  admission_number: string;
  roll_number: string | null;
  name: string;
  class_id: string;
  section_id: string;
  gender: Gender | null;
  dob: string | null;
  parent_name: string | null;
  parent_contact: string | null;
  email: string | null;
  address: string | null;
  photograph_url: string | null;
  status: StudentStatus;
  attendance_percentage: number | null;
  created_at: string;
  class_name: string | null;
  section_name: string | null;
}

export interface StudentCreate {
  admission_number: string;
  roll_number?: string | null;
  name: string;
  class_id: string;
  section_id: string;
  gender?: Gender | null;
  dob?: string | null;
  parent_name?: string | null;
  parent_contact?: string | null;
  email?: string | null;
  address?: string | null;
  photograph_url?: string | null;
}

export interface StudentUpdate {
  admission_number?: string;
  roll_number?: string | null;
  name?: string;
  class_id?: string;
  section_id?: string;
  gender?: Gender | null;
  dob?: string | null;
  parent_name?: string | null;
  parent_contact?: string | null;
  email?: string | null;
  address?: string | null;
  photograph_url?: string | null;
  status?: StudentStatus;
}

export interface StudentTransferRequest {
  new_class_id: string;
  new_section_id: string;
  effective_date: string;
}

export interface BulkImportResponse {
  success_count: number;
  failed_count: number;
  errors: Array<{ message: string }>;
}

// ============== Teacher ==============

export interface Teacher {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  department: string | null;
  assigned_classes: string[];
  assigned_subjects: string[];
  submission_percentage: number | null;
  status: UserStatus;
}

export interface TeacherCreate {
  name: string;
  email: string;
  phone?: string | null;
  department?: string | null;
  initial_password: string;
}

export interface TeacherUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  department?: string | null;
  status?: UserStatus;
}

// ============== Parent ==============

export interface Parent {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  relationship: string | null;
  children: Array<{ id: string; name: string; class_id: string; section_id: string }>;
  status: UserStatus;
}

export interface ParentCreate {
  name: string;
  email: string;
  phone?: string | null;
  relationship?: string | null;
  password: string;
  children_ids?: string[] | null;
}

export interface ParentUpdate {
  name?: string;
  email?: string;
  phone?: string | null;
  relationship?: string | null;
}

// ============== Class & Section ==============

export interface Section {
  id: string;
  class_id: string;
  name: string;
  capacity: number | null;
  class_teacher_id: string | null;
  student_count: number;
  class_teacher_name: string | null;
}

export interface SectionCreate {
  name: string;
  capacity?: number | null;
  class_teacher_id?: string | null;
}

export interface Class {
  id: string;
  name: string;
  academic_year: string;
  status: UserStatus;
  sections: Section[];
  total_students: number;
}

export interface ClassCreate {
  name: string;
  academic_year: string;
  status?: UserStatus;
  sections?: SectionCreate[] | null;
}

export interface ClassUpdate {
  name?: string;
  academic_year?: string;
  status?: UserStatus;
}

// ============== Subject ==============

export interface SubjectTeacherAssignment {
  class_id: string;
  section_id: string;
  teacher_id: string;
  teacher_name: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string | null;
  weekly_periods: number | null;
  assigned_classes: string[];
  assigned_teachers: SubjectTeacherAssignment[];
}

export interface SubjectCreate {
  name: string;
  code: string;
  description?: string | null;
  weekly_periods?: number | null;
}

export interface SubjectUpdate {
  name?: string;
  code?: string;
  description?: string | null;
  weekly_periods?: number | null;
}

export interface AssignTeacherRequest {
  class_id: string;
  section_id: string;
  teacher_id: string;
}

// ============== Attendance ==============

export interface AttendanceRecordBase {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string | null;
  remarks?: string | null;
}

export interface AttendanceRecord extends AttendanceRecordBase {
  id: string;
  student_name: string;
  roll_number: string | null;
}

export interface AttendanceCreate {
  class_id: string;
  section_id: string;
  subject_id: string;
  date: string;
  records: AttendanceRecordBase[];
  is_draft?: boolean;
}

export interface AttendanceUpdate {
  records?: AttendanceRecordBase[];
  is_draft?: boolean;
}

export interface Attendance {
  id: string;
  class_id: string;
  section_id: string;
  subject_id: string;
  date: string;
  records: AttendanceRecord[];
  submitted_by: string;
  submitted_at: string;
  is_locked: boolean;
  is_draft: boolean;
  class_name: string | null;
  section_name: string | null;
  subject_name: string | null;
  teacher_name: string | null;
}

export interface StudentAttendanceRecord {
  date: string;
  subject_id: string;
  subject_name: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  remarks: string | null;
}

export interface StudentAttendanceSummary {
  student_id: string;
  student_name: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  half_days: number;
  attendance_percentage: number;
  records: StudentAttendanceRecord[];
}

export interface AttendanceUnlockRequest {
  reason: string;
}

// ============== Leave ==============

export interface LeaveRequest {
  id: string;
  student_id: string;
  student_name: string;
  applicant_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url: string | null;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
}

export interface LeaveCreate {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  supporting_document_url?: string | null;
  student_id?: string | null;
}

export interface LeaveRejectionRequest {
  reason: string;
}

// ============== Holiday ==============

export interface Holiday {
  id: string;
  name: string;
  holiday_type: HolidayType;
  start_date: string;
  end_date: string;
  description: string | null;
  affects_classes: string[] | null;
}

export interface HolidayCreate {
  name: string;
  holiday_type: HolidayType;
  start_date: string;
  end_date: string;
  description?: string | null;
  affects_classes?: string[] | null;
}

export interface HolidayUpdate {
  name?: string;
  holiday_type?: HolidayType;
  start_date?: string;
  end_date?: string;
  description?: string | null;
  affects_classes?: string[] | null;
}

// ============== Timetable ==============

export interface PeriodConfig {
  id: string;
  period_number: number;
  start_time: string;
  end_time: string;
  period_type: PeriodType;
}

export interface TimetableEntry {
  id: string;
  class_id: string;
  section_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: DayOfWeek;
  period_number: number;
  subject_name: string;
  teacher_name: string;
  class_name: string | null;
  section_name: string | null;
  start_time: string | null;
  end_time: string | null;
}

export interface TimetableEntryCreate {
  class_id: string;
  section_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: DayOfWeek;
  period_number: number;
}

export interface TimetableEntryUpdate {
  subject_id?: string;
  teacher_id?: string;
}

// ============== Dashboard ==============

export interface DailyTrend {
  date: string;
  attendance_percentage: number;
  present: number;
  absent: number;
}

export interface ClassWiseAttendance {
  class_id: string;
  class_name: string;
  attendance_percentage: number;
  present: number;
  absent: number;
  total: number;
}

export interface RecentActivity {
  id: string;
  type: string;
  description: string;
  timestamp: string;
  user_name: string | null;
}

export interface AdminDashboard {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_attendance_percentage: number;
  present_today: number;
  absent_today: number;
  late_arrivals: number;
  pending_leave_requests: number;
  attendance_not_submitted: number;
  average_monthly_attendance: number;
  total_working_days: number;
  holidays_this_month: number;
  daily_trend: DailyTrend[];
  class_wise_attendance: ClassWiseAttendance[];
  recent_activity: RecentActivity[];
}

export interface TodayClass {
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  subject_id: string;
  subject_name: string;
  period_number: number;
  start_time: string;
  end_time: string;
  attendance_submitted: boolean;
}

export interface TeacherDashboard {
  assigned_classes_count: number;
  today_classes: TodayClass[];
  attendance_pending: number;
  attendance_completed: number;
  today_timetable: TimetableEntry[];
}

export interface MonthlyBreakdown {
  month: string;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
}

export interface SubjectWiseAttendance {
  subject_id: string;
  subject_name: string;
  total_classes: number;
  attended: number;
  attendance_percentage: number;
}

export interface UpcomingHoliday {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  holiday_type: HolidayType;
}

export interface StudentDashboard {
  overall_attendance_percentage: number;
  today_status: AttendanceStatus | null;
  monthly_breakdown: MonthlyBreakdown[];
  subject_wise_attendance: SubjectWiseAttendance[];
  pending_leave_requests: number;
  upcoming_holidays: UpcomingHoliday[];
}

export interface ChildInfo {
  id: string;
  name: string;
  class_name: string;
  section_name: string;
  attendance_percentage: number;
  today_status: AttendanceStatus | null;
}

export interface ParentDashboard {
  children: ChildInfo[];
  selected_child_id: string | null;
  child_attendance_percentage: number | null;
  today_attendance: AttendanceStatus | null;
  monthly_trend: MonthlyBreakdown[];
  low_attendance_alert: boolean;
}

// ============== Reports ==============

export interface ReportFilters {
  start_date: string;
  end_date: string;
  class_id?: string | null;
  section_id?: string | null;
  student_id?: string | null;
  subject_id?: string | null;
}

export interface DailyRecord {
  date: string;
  status: AttendanceStatus;
  subject: string | null;
}

export interface SubjectBreakdown {
  subject_id: string;
  subject_name: string;
  total_classes: number;
  present: number;
  absent: number;
  late: number;
  attendance_percentage: number;
}

export interface StudentAttendanceReport {
  student: {
    id: string;
    name: string;
    admission_number: string;
    roll_number: string | null;
    class_name: string | null;
    section_name: string | null;
  };
  date_range: { start_date: string; end_date: string };
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
  daily_records: DailyRecord[];
  subject_breakdown: SubjectBreakdown[] | null;
}

export interface StudentRanking {
  rank: number;
  student_id: string;
  student_name: string;
  roll_number: string | null;
  attendance_percentage: number;
  present_days: number;
  absent_days: number;
}

export interface DailySummary {
  date: string;
  present: number;
  absent: number;
  late: number;
  leave: number;
  total: number;
  attendance_percentage: number;
}

export interface MonthlyTrend {
  month: string;
  attendance_percentage: number;
}

export interface ClassAttendanceReport {
  class_info: {
    id: string;
    name: string;
    section_id: string | null;
    section_name: string | null;
    academic_year: string;
  };
  date_range: { start_date: string; end_date: string };
  average_attendance: number;
  student_rankings: StudentRanking[];
  daily_summary: DailySummary[];
  monthly_trend: MonthlyTrend[];
}

export interface ConsecutiveAbsenceStudent {
  student_id: string;
  student_name: string;
  class_name: string;
  section_name: string;
  consecutive_days: number;
  start_date: string;
  end_date: string;
  parent_contact: string | null;
}

export interface ConsecutiveAbsenceReport {
  threshold_days: number;
  students: ConsecutiveAbsenceStudent[];
}

export interface TeacherSubmission {
  teacher_id: string;
  teacher_name: string;
  total_expected: number;
  total_submitted: number;
  submission_rate: number;
  pending_count: number;
  average_submission_time: string | null;
}

export interface TeacherSubmissionReport {
  date_range: { start_date: string; end_date: string };
  teachers: TeacherSubmission[];
}

export interface ExportRequest {
  report_type: string;
  format: 'pdf' | 'xlsx' | 'csv';
  filters: ReportFilters;
}

// ============== Pagination ==============

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
