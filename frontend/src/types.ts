/**
 * TypeScript types for the Student Attendance Tracking System
 */

// Enums as string literal unions
export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED';

// User types
export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  password: string;
}

export interface UserUpdate {
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  is_active?: boolean;
}

// Student types
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  grade: string | null;
  date_of_birth: string | null;
  enrollment_date: string;
  status: StudentStatus;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  grade?: string;
  date_of_birth?: string;
  enrollment_date: string;
  status?: StudentStatus;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  grade?: string;
  date_of_birth?: string;
  status?: StudentStatus;
}

// Class types
export interface ScheduleSession {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface ClassSchedule {
  timezone: string;
  sessions: ScheduleSession[];
}

export interface ClassModel {
  id: string;
  class_code: string;
  name: string;
  subject: string | null;
  description: string | null;
  room: string | null;
  schedule: ClassSchedule | null;
  teacher_id: string | null;
  max_students: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  class_code: string;
  name: string;
  subject?: string;
  description?: string;
  room?: string;
  schedule?: ClassSchedule;
  teacher_id?: string;
  max_students?: number;
}

export interface ClassUpdate {
  name?: string;
  subject?: string;
  description?: string;
  room?: string;
  schedule?: ClassSchedule;
  teacher_id?: string;
  max_students?: number;
  is_active?: boolean;
}

// Attendance types
export interface AttendanceRecord {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  notes: string | null;
  marked_by: string;
  marked_at: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface AttendanceBulkCreate {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

export interface AttendanceBulkResponse {
  class_id: string;
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  records: AttendanceRecord[];
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

// Summary types
export interface AttendanceSummary {
  total_classes: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}

export interface StudentAttendanceSummary {
  student_id: string;
  student_name: string;
  summary: AttendanceSummary;
}

export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  summary: AttendanceSummary;
}

// Report types
export interface DailyAttendanceReport {
  date: string;
  class_id: string;
  class_name: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  records: AttendanceRecord[];
}

export interface StudentAttendanceReport {
  student: Student;
  start_date: string;
  end_date: string;
  summary: AttendanceSummary;
  records: AttendanceRecord[];
}

export interface ClassAttendanceReport {
  class_info: ClassModel;
  start_date: string;
  end_date: string;
  summary: AttendanceSummary;
  daily_reports: DailyAttendanceReport[];
}

// Dashboard types
export interface DashboardMetrics {
  total_students: number;
  total_classes: number;
  total_teachers: number;
  todays_attendance_rate: number;
  weekly_attendance_rate: number;
  students_below_threshold: number;
  classes_today: number;
}

export interface StudentBelowThreshold {
  student: Student;
  attendance_rate: number;
  total_records: number;
}

// Generic response types
export interface HealthResponse {
  status: string;
  version: string;
}

export interface MessageResponse {
  message: string;
}
