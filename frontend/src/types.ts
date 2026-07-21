/**
 * TypeScript interfaces for Student Attendance Tracker
 */

// Attendance status types
export type AttendanceStatus = 'P' | 'A' | 'L' | 'E';

export const AttendanceStatusLabels: Record<AttendanceStatus, string> = {
  P: 'Present',
  A: 'Absent',
  L: 'Late',
  E: 'Excused',
};

export const AttendanceStatusColors: Record<AttendanceStatus, string> = {
  P: 'var(--color-success)',
  A: 'var(--color-danger)',
  L: 'var(--color-warning)',
  E: 'var(--color-info)',
};

// Teacher interfaces
export interface Teacher {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface TeacherLogin {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  teacher: Teacher;
}

// Class interfaces
export interface ClassCreate {
  name: string;
  subject?: string | null;
  schedule?: string | null;
}

export interface ClassUpdate {
  name?: string | null;
  subject?: string | null;
  schedule?: string | null;
}

export interface ClassResponse {
  id: string;
  teacher_id: string;
  name: string;
  subject: string | null;
  schedule: string | null;
  is_archived: boolean;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassWithStats extends ClassResponse {
  today_attendance_rate: number | null;
  today_marked: number;
  today_total: number;
}

// Student interfaces
export interface StudentCreate {
  first_name: string;
  last_name: string;
  student_id?: string | null;
}

export interface StudentUpdate {
  first_name?: string | null;
  last_name?: string | null;
  student_id?: string | null;
}

export interface Student {
  id: string;
  class_id: string;
  first_name: string;
  last_name: string;
  student_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentWithAttendance extends Student {
  attendance_status: AttendanceStatus | null;
  attendance_notes: string | null;
}

export interface StudentAttendanceHistory extends Student {
  attendance_rate: number;
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
}

// Attendance interfaces
export interface AttendanceMarkRequest {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}

export interface AttendanceBulkRequest {
  date: string;
  records: AttendanceMarkRequest[];
}

export interface AttendanceMarkAllRequest {
  date: string;
  status: AttendanceStatus;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  marked_by: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  unmarked: number;
  attendance_rate: number;
}

export interface AttendanceForDate {
  class_id: string;
  date: string;
  students: StudentWithAttendance[];
  summary: AttendanceSummary;
}

export interface StudentAttendanceRecord {
  date: string;
  status: AttendanceStatus;
  notes: string | null;
}

// Report interfaces
export interface DailyTrend {
  date: string;
  attendance_rate: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface TrendReport {
  class_id: string;
  period: string;
  trends: DailyTrend[];
  average_rate: number;
}

export interface AtRiskStudent {
  id: string;
  first_name: string;
  last_name: string;
  student_id: string | null;
  attendance_rate: number;
  absent_days: number;
  total_days: number;
}

export interface AtRiskReport {
  class_id: string;
  threshold: number;
  students: AtRiskStudent[];
}

// CSV Import
export interface CSVImportResult {
  success: boolean;
  imported: number;
  errors: string[];
  warnings: string[];
}
