// User Types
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
  date_of_birth: string;
  parent_phone: string;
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

// Teacher Types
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
  phone?: string;
  department?: string;
  assigned_classes?: string[];
  assigned_subjects?: string[];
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

export interface ClassCreate {
  name: string;
  sections: string[];
  academic_year: string;
  class_teacher_id?: string;
}

export interface ClassUpdate {
  name?: string;
  sections?: string[];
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
  assigned_classes?: string[];
  weekly_periods?: number;
}

// Attendance Types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave' | 'holiday';

export interface AttendanceEntry {
  student_id: string;
  status: AttendanceStatus;
  remarks: string | null;
}

export interface Attendance {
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
}

export interface AttendanceCreate {
  class_id: string;
  section: string;
  subject_id: string;
  date: string;
  entries: AttendanceEntry[];
  is_draft?: boolean;
}

export interface AttendanceHistoryItem {
  date: string;
  status: AttendanceStatus;
  subject_name: string;
  remarks: string | null;
}

// Timetable Types
export type Day = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday';

export interface TimetableSlot {
  day: Day;
  start_time: string;
  end_time: string;
  subject_id: string;
  teacher_id: string;
}

export interface Timetable {
  id: string;
  class_id: string;
  class_name: string;
  section: string;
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
  section?: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  leave_days: number;
  attendance_percentage: number;
  monthly_breakdown?: Array<{
    month: string;
    present: number;
    absent: number;
    late: number;
    leave: number;
  }>;
  subject_wise?: Array<{
    subject: string;
    percentage: number;
  }>;
}

export interface ClassReport {
  class_id: string;
  class_name: string;
  section: string;
  total_students: number;
  average_attendance: number;
  students_below_threshold: Array<{
    student_id: string;
    student_name: string;
    attendance_percentage: number;
  }>;
  daily_attendance: Array<{
    date: string;
    present: number;
    total: number;
  }>;
}

// Paginated Response
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
