// User and Auth Types
export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';
export type UserStatus = 'active' | 'inactive';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

// Alias for UserOut
export type UserOut = User;
export type UserUpdate = Partial<User>;

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  role: UserRole;
}

// Student Types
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
  date_of_birth?: string | null;
  parent_phone?: string | null;
  address?: string | null;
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
  status?: UserStatus;
  parent_name?: string;
  parent_email?: string;
}

export interface StudentTransfer {
  target_class_id: string;
  target_section: string;
}

// Teacher Types
export interface Teacher {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  department: string;
  assigned_classes: string[];
  assigned_subjects: string[];
  submission_percentage: number;
  is_class_teacher: boolean;
  class_teacher_of: string | null;
  status: string;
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
  status?: UserStatus;
}

// Class Types
export interface Class {
  id: string;
  name: string;
  sections: string[];
  class_teacher_id: string | null;
  class_teacher_name: string | null;
  student_count: number;
  academic_year: string;
}

// Alias for ClassOut
export type ClassOut = Class;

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

// Subject Types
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
  assigned_teachers?: string[];
  weekly_periods?: number;
}

// Attendance Types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';

export interface AttendanceEntry {
  student_id: string;
  status: AttendanceStatus;
  remarks?: string | null;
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
  submitted_by_name?: string | null;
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
  entries: AttendanceEntry[];
}

export interface AttendanceAudit {
  id: string;
  attendance_id: string;
  student_id: string;
  student_name?: string | null;
  old_status: string;
  new_status: string;
  changed_by: string;
  changed_by_name?: string | null;
  changed_at: string;
}

// Timetable Types
export type DayType = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

export interface TimetableSlot {
  day: DayType;
  start_time: string;
  end_time: string;
  subject_id: string;
  teacher_id: string;
  subject_name?: string | null;
  teacher_name?: string | null;
}

export interface Timetable {
  id: string;
  class_id: string;
  class_name?: string | null;
  section: string;
  slots: TimetableSlot[];
}

export interface TimetableCreate {
  class_id: string;
  section: string;
  slots: TimetableSlot[];
}

export interface TimetableUpdate {
  slots: TimetableSlot[];
}

// Holiday Types
export type HolidayType = 'national' | 'religious' | 'school';

export interface Holiday {
  id: string;
  name: string;
  type: string;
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

// Leave Types
export type LeaveType = 'sick' | 'personal' | 'family' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface Leave {
  id: string;
  student_id: string;
  student_name: string;
  start_date: string;
  end_date: string;
  reason: string;
  type: string;
  status: LeaveStatus;
  reviewed_by: string | null;
  reviewed_by_name?: string | null;
  review_remarks: string | null;
  applied_at: string;
  reviewed_at?: string | null;
}

export interface LeaveCreate {
  start_date: string;
  end_date: string;
  reason: string;
  type: LeaveType;
}

export interface LeaveApproval {
  remarks?: string;
}

// Notification Types
export type NotificationType = 'alert' | 'info' | 'warning';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

// Settings Types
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

// Report Types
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
  monthly_breakdown: MonthlyBreakdown[];
}

export interface MonthlyBreakdown {
  month: string;
  percentage: number;
  present: number;
  absent: number;
}

export interface ClassReport {
  class_id: string;
  class_name: string;
  section: string;
  total_students: number;
  average_attendance: number;
  highest_attendance: StudentBreakdown;
  lowest_attendance: StudentBreakdown;
  student_breakdown: StudentBreakdown[];
}

export interface StudentBreakdown {
  student_id?: string;
  student_name: string;
  percentage: number;
  present?: number;
  absent?: number;
}

export interface ConsecutiveAbsenceReport {
  student_id: string;
  student_name: string;
  class_name: string;
  section: string;
  consecutive_days: number;
  start_date: string;
  end_date: string;
  parent_name: string;
  parent_email: string;
}

export interface TeacherSubmissionReport {
  teacher_id: string;
  teacher_name: string;
  expected_submissions: number;
  actual_submissions: number;
  submission_percentage: number;
  pending_today: number;
}

// Dashboard Types
export interface DashboardMetrics {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_attendance_percentage: number;
  present_today: number;
  absent_today: number;
  late_arrivals: number;
  pending_leaves: number;
}

// Common Types
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
