// User types
export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';
export type UserStatus = 'active' | 'inactive';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  role: UserRole;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordReset {
  token: string;
  new_password: string;
}

// Student types
export type Gender = 'male' | 'female' | 'other';

export interface Student {
  id: string;
  name: string;
  admission_number: string;
  class_id: string;
  class_name: string;
  section: string;
  gender: string;
  status: string;
  attendance_percentage: number;
  parent_name: string;
  parent_email: string;
  parent_phone: string;
  date_of_birth: string;
  address: string | null;
}

export interface StudentCreate {
  name: string;
  admission_number: string;
  class_id: string;
  section: string;
  date_of_birth: string;
  gender: Gender;
  parent_name: string;
  parent_email: string;
  parent_phone: string;
  address?: string;
}

export interface StudentUpdate {
  name?: string;
  class_id?: string;
  section?: string;
  parent_phone?: string;
  address?: string;
  status?: 'active' | 'inactive';
}

export interface StudentTransfer {
  target_class_id: string;
  target_section: string;
}

// Teacher types
export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  assigned_classes: string[];
  assigned_subjects: string[];
  submission_percentage: number;
  is_class_teacher: boolean;
  class_teacher_of: string | null;
}

export interface TeacherCreate {
  name: string;
  email: string;
  phone: string;
  department: string;
  assigned_classes?: string[];
  assigned_subjects?: string[];
}

export interface TeacherUpdate {
  name?: string;
  email?: string;
  phone?: string;
  department?: string;
  assigned_classes?: string[];
  assigned_subjects?: string[];
}

// Class types
export interface Class {
  id: string;
  name: string;
  sections: string[];
  class_teacher_id: string | null;
  class_teacher_name: string | null;
  student_count: number;
  academic_year: string;
}

export interface ClassCreate {
  name: string;
  sections: string[];
  academic_year: string;
  class_teacher_id?: string;
}

export interface ClassUpdate {
  name?: string;
  sections?: string[];
  academic_year?: string;
  class_teacher_id?: string;
}

// Subject types
export interface Subject {
  id: string;
  name: string;
  code: string;
  assigned_classes: string[];
  assigned_teachers: string[];
  weekly_periods: number;
}

export interface SubjectCreate {
  name: string;
  code: string;
  assigned_classes?: string[];
  weekly_periods?: number;
}

export interface SubjectUpdate {
  name?: string;
  code?: string;
  assigned_classes?: string[];
  weekly_periods?: number;
}

// Attendance types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';

export interface AttendanceEntry {
  student_id: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceRecord {
  id: string;
  class_id: string;
  class_name: string;
  section: string;
  subject_id: string;
  subject_name: string;
  date: string;
  entries: AttendanceEntry[];
  submitted_by: string;
  submitted_by_name: string;
  submitted_at: string;
  is_locked: boolean;
  is_draft: boolean;
}

export interface AttendanceCreate {
  class_id: string;
  section: string;
  subject_id: string;
  date: string;
  entries: AttendanceEntry[];
  is_draft?: boolean;
}

export interface AttendanceUpdate {
  entries?: AttendanceEntry[];
  is_draft?: boolean;
}

export interface AttendanceAudit {
  id: string;
  attendance_id: string;
  student_id: string;
  student_name: string;
  old_status: string;
  new_status: string;
  changed_by: string;
  changed_by_name: string;
  changed_at: string;
}

// Timetable types
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

export interface TimetableSlot {
  day: DayOfWeek;
  start_time: string;
  end_time: string;
  subject_id: string;
  teacher_id: string;
  subject_name?: string;
  teacher_name?: string;
}

export interface Timetable {
  id: string;
  class_id: string;
  class_name: string;
  section: string;
  slots: TimetableSlot[];
}

export interface TimetableCreate {
  class_id: string;
  section: string;
  slots: TimetableSlot[];
}

export interface TimetableUpdate {
  slots?: TimetableSlot[];
}

// Holiday types
export type HolidayType = 'national' | 'religious' | 'school';

export interface Holiday {
  id: string;
  name: string;
  type: HolidayType;
  start_date: string;
  end_date: string;
}

export interface HolidayCreate {
  name: string;
  type: HolidayType;
  start_date: string;
  end_date: string;
}

export interface HolidayUpdate {
  name?: string;
  type?: HolidayType;
  start_date?: string;
  end_date?: string;
}

// Leave types
export type LeaveType = 'sick' | 'personal' | 'family' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface Leave {
  id: string;
  student_id: string;
  student_name: string;
  class_name: string;
  section: string;
  start_date: string;
  end_date: string;
  reason: string;
  type: LeaveType;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  review_remarks: string | null;
  created_at: string;
}

export interface LeaveCreate {
  start_date: string;
  end_date: string;
  reason: string;
  type: LeaveType;
}

export interface LeaveApprove {
  review_remarks?: string;
  remarks?: string;
}

export interface LeaveReject {
  review_remarks?: string;
  remarks?: string;
}

// Notification types
export type NotificationType = 'alert' | 'info' | 'warning';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

// Settings types
export interface Settings {
  school_name: string;
  school_address: string;
  academic_year: string;
  attendance_lock_time: string;
  late_threshold_minutes: number;
  low_attendance_threshold: number;
  weekend_days: string[];
}

export interface SettingsUpdate {
  school_name?: string;
  school_address?: string;
  academic_year?: string;
  attendance_lock_time?: string;
  late_threshold_minutes?: number;
  low_attendance_threshold?: number;
  weekend_days?: string[];
}

// Report types
export interface StudentReport {
  student_id: string;
  student_name: string;
  class_name: string;
  section: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
  monthly_breakdown: {
    month: string;
    present: number;
    absent: number;
    late: number;
    leave: number;
  }[];
}

export interface ClassReport {
  class_id: string;
  class_name: string;
  section: string;
  total_students: number;
  average_attendance: number;
  students: StudentReport[];
}

export interface ConsecutiveAbsenceReport {
  student_id: string;
  student_name: string;
  class_name: string;
  section: string;
  consecutive_days: number;
  start_date: string;
  end_date: string;
  last_absent_date?: string;
}

export interface TeacherSubmissionReport {
  teacher_id: string;
  teacher_name: string;
  expected_submissions: number;
  actual_submissions: number;
  submission_percentage: number;
}

// Paginated response
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Common types
export interface MessageResponse {
  message: string;
}

// Dashboard stats
export interface DashboardStats {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_attendance_percentage: number;
  pending_leaves: number;
  low_attendance_students: number;
}
