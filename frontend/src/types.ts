/**
 * TypeScript types for the Attendance Tracking System
 */

// Enums as string literal unions
export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'GRADUATED' | 'TRANSFERRED';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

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

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
}

// Student types
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  date_of_birth: string | null;
  grade: string | null;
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
  email?: string | null;
  date_of_birth?: string | null;
  grade?: string | null;
  enrollment_date?: string | null;
  status?: StudentStatus;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string | null;
  date_of_birth?: string | null;
  grade?: string | null;
  status?: StudentStatus;
}

export interface StudentListResponse {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
}

// Class types
export interface ClassScheduleSession {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface ClassSchedule {
  timezone: string;
  sessions: ClassScheduleSession[];
}

export interface ClassInfo {
  id: string;
  class_code: string;
  name: string;
  subject: string | null;
  description: string | null;
  room: string | null;
  schedule: ClassSchedule | null;
  max_students: number;
  is_active: boolean;
  teacher_id: string | null;
  teacher_name: string | null;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  class_code: string;
  name: string;
  subject?: string | null;
  description?: string | null;
  room?: string | null;
  schedule?: ClassSchedule | null;
  max_students?: number;
  teacher_id?: string | null;
}

export interface ClassUpdate {
  name?: string;
  subject?: string | null;
  description?: string | null;
  room?: string | null;
  schedule?: ClassSchedule | null;
  max_students?: number;
  is_active?: boolean;
  teacher_id?: string | null;
}

export interface ClassListResponse {
  items: ClassInfo[];
  total: number;
  page: number;
  page_size: number;
}

// Attendance types
export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  arrival_time: string | null;
  notes: string | null;
  marked_by: string;
  marked_by_name: string;
  marked_at: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string | null;
  notes?: string | null;
}

export interface AttendanceBulkCreate {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time?: string | null;
  notes?: string | null;
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  arrival_time?: string | null;
  notes?: string | null;
}

export interface AttendanceListResponse {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceBulkResponse {
  success: boolean;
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

// Summary types
export interface StudentAttendanceSummary {
  student_id: string;
  student_name: string;
  total_classes: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}

export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  total_sessions: number;
  avg_attendance_rate: number;
  total_enrolled: number;
}

export interface DailyAttendanceReport {
  date: string;
  total_classes: number;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}

export interface InstitutionReport {
  date_range_start: string;
  date_range_end: string;
  total_students: number;
  total_classes: number;
  total_attendance_records: number;
  overall_attendance_rate: number;
  students_below_threshold: number;
  classes: ClassAttendanceSummary[];
}

// Dashboard types
export interface DashboardMetrics {
  total_students: number;
  total_classes: number;
  todays_attendance_rate: number;
  students_below_threshold: number;
  recent_absences: number;
  pending_classes_today: number;
}

// Enrollment types
export interface EnrollmentCreate {
  student_ids: string[];
}

// Health check
export interface HealthResponse {
  status: string;
  timestamp: string;
}
