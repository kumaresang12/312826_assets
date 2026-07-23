// User and Auth types
export type UserRole = 'TEACHER' | 'ADMINISTRATOR';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Student types
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  grade_level: string;
  is_active: boolean;
}

// Class types
export interface Class {
  id: string;
  name: string;
  grade_level: string;
  academic_year: string;
  is_active: boolean;
  student_count?: number | null;
}

// Attendance types
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export type ReasonCode = 'ILLNESS' | 'FAMILY_EMERGENCY' | 'MEDICAL_APPOINTMENT' | 'SCHOOL_ACTIVITY' | 'OTHER';

export interface AttendanceRecordCreate {
  student_id: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  reason_notes?: string | null;
}

export interface AttendanceSubmission {
  class_id: string;
  date: string;
  records: AttendanceRecordCreate[];
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  reason_notes?: string | null;
  marked_by: string;
  marked_at: string;
  updated_by?: string | null;
  updated_at?: string | null;
}

export interface AttendanceRecordResponse {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  reason_code?: ReasonCode | null;
  reason_notes?: string | null;
  marked_by: string;
  marked_by_name: string;
  marked_at: string;
  updated_by?: string | null;
  updated_at?: string | null;
}

export interface StudentAttendanceEntry {
  student: Student;
  attendance: AttendanceRecord | null;
}

export interface ClassAttendanceResponse {
  class_info: Class;
  date: string;
  entries: StudentAttendanceEntry[];
}

export interface AbsenceReason {
  code: ReasonCode;
  display_name: string;
}

// Notification types
export type NotificationType = 'ABSENCE' | 'LATE' | 'EXCUSED';

export interface Notification {
  id: string;
  parent_id: string;
  parent_name: string;
  student_id: string;
  student_name: string;
  attendance_record_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
}

// Report types
export interface AttendanceStatistics {
  daily_rate: number;
  weekly_rate: number;
  monthly_rate: number;
  total_students: number;
  total_present: number;
  total_absent: number;
  total_late: number;
  total_excused: number;
  chronic_absence_list: Student[];
}

export interface ClassSubmissionStatus {
  class_info: Class;
  teacher_name: string;
  submitted: boolean;
  submitted_at?: string | null;
}

export interface DailySubmissionStatus {
  date: string;
  classes: ClassSubmissionStatus[];
  total_classes: number;
  submitted_count: number;
  pending_count: number;
}

// Filter types
export interface AttendanceReportFilters {
  start_date?: string;
  end_date?: string;
  class_id?: string;
  grade_level?: string;
  student_id?: string;
  status?: AttendanceStatus;
}
