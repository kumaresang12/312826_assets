// User types
export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  reference_id: string | null;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

// Student types
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED' | 'TRANSFERRED';

export interface Student {
  id: string;
  student_id: string;
  admission_number: string;
  roll_number: string;
  first_name: string;
  last_name: string;
  photograph: string | null;
  gender: Gender;
  date_of_birth: string;
  class_id: string;
  section_id: string;
  class_name: string | null;
  section_name: string | null;
  father_name: string;
  mother_name: string | null;
  parent_contact: string;
  parent_email: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergency_contact: string | null;
  academic_year: string;
  admission_date: string;
  previous_school: string | null;
  status: StudentStatus;
  attendance_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  admission_number: string;
  roll_number: string;
  first_name: string;
  last_name: string;
  gender: Gender;
  date_of_birth: string;
  class_id: string;
  section_id: string;
  father_name: string;
  mother_name?: string;
  parent_contact: string;
  parent_email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergency_contact?: string;
  academic_year: string;
  admission_date: string;
  previous_school?: string;
  photograph?: string;
}

export interface StudentUpdate {
  roll_number?: string;
  first_name?: string;
  last_name?: string;
  gender?: Gender;
  date_of_birth?: string;
  class_id?: string;
  section_id?: string;
  father_name?: string;
  mother_name?: string;
  parent_contact?: string;
  parent_email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  emergency_contact?: string;
  status?: StudentStatus;
  photograph?: string;
}

export interface StudentTransferRequest {
  new_class_id: string;
  new_section_id: string;
  new_roll_number?: string;
}

export interface BulkPromoteRequest {
  student_ids: string[];
  target_class_id: string;
  target_section_id: string;
}

// Teacher types
export type TeacherStatus = 'ACTIVE' | 'INACTIVE';

export interface Teacher {
  id: string;
  teacher_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department: string | null;
  qualification: string | null;
  joining_date: string;
  status: TeacherStatus;
  submission_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface TeacherCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  department?: string;
  qualification?: string;
  joining_date: string;
}

export interface TeacherUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  department?: string;
  qualification?: string;
  status?: TeacherStatus;
}

// Class types
export type ClassStatus = 'ACTIVE' | 'ARCHIVED';

export interface Class {
  id: string;
  name: string;
  academic_year: string;
  status: ClassStatus;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  academic_year: string;
}

export interface ClassUpdate {
  name?: string;
  academic_year?: string;
  status?: ClassStatus;
}

// Section types
export interface Section {
  id: string;
  class_id: string;
  name: string;
  class_teacher_id: string | null;
  class_teacher_name: string | null;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface SectionCreate {
  class_id: string;
  name: string;
  class_teacher_id?: string;
}

export interface SectionUpdate {
  name?: string;
  class_teacher_id?: string;
}

// Subject types
export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string | null;
  weekly_periods: number;
  created_at: string;
  updated_at: string;
}

export interface SubjectCreate {
  name: string;
  code: string;
  description?: string;
  weekly_periods?: number;
}

export interface SubjectUpdate {
  name?: string;
  code?: string;
  description?: string;
  weekly_periods?: number;
}

// Attendance types
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE' | 'HOLIDAY';

export interface Attendance {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  section_id: string;
  subject_id: string | null;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  marked_at: string;
  remarks: string | null;
  is_locked: boolean;
  is_draft: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecordCreate {
  student_id: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceSubmit {
  class_id: string;
  section_id: string;
  subject_id?: string;
  date: string;
  records: AttendanceRecordCreate[];
  is_draft?: boolean;
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceAudit {
  id: string;
  attendance_id: string;
  previous_status: AttendanceStatus | null;
  new_status: AttendanceStatus;
  changed_by: string;
  changed_at: string;
  reason: string | null;
}

export interface AttendanceDraft {
  class_id: string;
  section_id: string;
  subject_id: string | null;
  date: string;
  records: AttendanceRecordCreate[];
  saved_at: string;
}

// Timetable types
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface TimetableEntry {
  id: string;
  class_id: string;
  section_id: string;
  subject_id: string;
  subject_name: string;
  teacher_id: string;
  teacher_name: string;
  day_of_week: DayOfWeek;
  period_number: number;
  start_time: string;
  end_time: string;
  created_at: string;
  updated_at: string;
}

export interface TimetableEntryCreate {
  class_id: string;
  section_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: DayOfWeek;
  period_number: number;
  start_time: string;
  end_time: string;
}

export interface TimetableEntryUpdate {
  subject_id?: string;
  teacher_id?: string;
  start_time?: string;
  end_time?: string;
}

// Leave types
export type ApplicantType = 'STUDENT' | 'TEACHER';
export type LeaveType = 'SICK' | 'PERSONAL' | 'FAMILY' | 'OTHER';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface Leave {
  id: string;
  applicant_type: ApplicantType;
  applicant_id: string;
  applicant_name: string;
  start_date: string;
  end_date: string;
  reason: string;
  leave_type: LeaveType;
  status: LeaveStatus;
  applied_at: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveCreate {
  applicant_type: ApplicantType;
  applicant_id: string;
  start_date: string;
  end_date: string;
  reason: string;
  leave_type: LeaveType;
}

export interface LeaveUpdate {
  start_date?: string;
  end_date?: string;
  reason?: string;
  leave_type?: LeaveType;
}

export interface LeaveRejectRequest {
  rejection_reason: string;
}

// Holiday types
export type HolidayType = 'NATIONAL' | 'REGIONAL' | 'SCHOOL';

export interface Holiday {
  id: string;
  name: string;
  type: HolidayType;
  start_date: string;
  end_date: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface HolidayCreate {
  name: string;
  type: HolidayType;
  start_date: string;
  end_date: string;
  description?: string;
}

export interface HolidayUpdate {
  name?: string;
  type?: HolidayType;
  start_date?: string;
  end_date?: string;
  description?: string;
}

// Calendar types
export type EventType = 'EXAM' | 'EVENT' | 'PARENT_MEETING' | 'FUNCTION' | 'OTHER';

export interface CalendarEvent {
  id: string;
  title: string;
  event_type: EventType;
  start_date: string;
  end_date: string;
  description: string | null;
  applicable_classes: string[];
  created_at: string;
  updated_at: string;
}

export interface CalendarEventCreate {
  title: string;
  event_type: EventType;
  start_date: string;
  end_date: string;
  description?: string;
  applicable_classes?: string[];
}

export interface CalendarEventUpdate {
  title?: string;
  event_type?: EventType;
  start_date?: string;
  end_date?: string;
  description?: string;
  applicable_classes?: string[];
}

// Notification types
export type NotificationType = 'ATTENDANCE_MISSING' | 'LOW_ATTENDANCE' | 'LEAVE_APPROVAL' | 'LEAVE_REJECTION' | 'HOLIDAY' | 'ANNOUNCEMENT';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationCreate {
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
}

export interface NotificationBroadcast {
  title: string;
  message: string;
  type: NotificationType;
  recipient_roles?: UserRole[];
}

// Settings types
export interface SchoolSettings {
  school_name: string;
  logo_url: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  academic_year: string;
  timezone: string;
}

export interface AttendanceSettings {
  lock_time_hours: number;
  late_threshold_minutes: number;
  low_attendance_threshold: number;
  working_days: number[];
  session_timeout_minutes: number;
}

export interface Settings {
  school: SchoolSettings;
  attendance: AttendanceSettings;
}

// Dashboard types
export interface AdminDashboard {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_attendance_percentage: number;
  present_today: number;
  absent_today: number;
  late_today: number;
  pending_leave_requests: number;
  recent_activities: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
  }>;
}

export interface TeacherDashboard {
  assigned_classes: number;
  today_periods: number;
  attendance_pending: number;
  attendance_completed: number;
  submission_percentage: number;
  recent_activities: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
  }>;
}

export interface StudentDashboard {
  attendance_percentage: number;
  today_status: string | null;
  present_days: number;
  absent_days: number;
  late_days: number;
  pending_leaves: number;
  approved_leaves: number;
}

export interface ParentDashboard {
  children: Array<{
    id: string;
    name: string;
    class_name: string;
    section_name: string;
    attendance_percentage: number;
    today_status: string | null;
  }>;
}

export interface TrendData {
  date: string;
  value: number;
}

export interface ComparisonData {
  class_name: string;
  attendance_percentage: number;
}

// Report types
export interface StudentAttendanceReport {
  student: Student;
  date_range: { start: string; end: string };
  total_working_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  half_days: number;
  leave_days: number;
  attendance_percentage: number;
  subject_wise: Array<{
    subject_id: string;
    subject_name: string;
    present: number;
    absent: number;
    percentage: number;
  }>;
  daily_records: Array<{
    date: string;
    status: AttendanceStatus;
    remarks: string | null;
  }>;
}

export interface ClassAttendanceReport {
  class_info: Class;
  section_info: Section | null;
  date_range: { start: string; end: string };
  total_students: number;
  average_attendance: number;
  student_rankings: Array<{
    student_id: string;
    student_name: string;
    attendance_percentage: number;
    rank: number;
  }>;
}

export interface SchoolReport {
  date_range: { start: string; end: string };
  total_students: number;
  total_working_days: number;
  overall_attendance_percentage: number;
  class_wise_summary: Array<{
    class_id: string;
    class_name: string;
    student_count: number;
    average_attendance: number;
  }>;
  monthly_trend: Array<{
    month: string;
    percentage: number;
  }>;
}

export interface LowAttendanceStudent {
  student_id: string;
  student_name: string;
  class_name: string;
  section_name: string;
  attendance_percentage: number;
}

export interface ConsecutiveAbsenceStudent {
  student_id: string;
  student_name: string;
  class_name: string;
  section_name: string;
  consecutive_days: number;
  start_date: string;
}

// Common types
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SearchResult {
  type: 'student' | 'teacher' | 'class' | 'subject';
  id: string;
  name: string;
  details: string;
}

export interface PendingAttendance {
  class_id: string;
  class_name: string;
  section_id: string;
  section_name: string;
  date: string;
  subject_id: string | null;
  subject_name: string | null;
}
