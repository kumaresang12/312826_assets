/**
 * TypeScript types for Student Attendance Tracking System.
 * Mirrors backend Pydantic schemas.
 */

// Enums as string literal unions
export type UserRole = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED" | "TRANSFERRED";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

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
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  grade?: string;
  date_of_birth?: string;
  enrollment_date?: string;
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

export interface ClassInfo {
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
  enrolled_count: number;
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
  class_code?: string;
  name?: string;
  subject?: string;
  description?: string;
  room?: string;
  schedule?: ClassSchedule;
  teacher_id?: string;
  max_students?: number;
  is_active?: boolean;
}

// Enrollment types
export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  enrolled_at: string;
  status: string;
}

export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
}

// Attendance types
export interface Attendance {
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

export interface AttendanceWithStudent extends Attendance {
  student_name: string;
  student_code: string;
}

export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface BulkAttendanceRequest {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

export interface BulkAttendanceResponse {
  success: boolean;
  class_id: string;
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  records: Attendance[];
}

// Summary and report types
export interface AttendanceSummary {
  total_classes: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}

export interface StudentAttendanceReport {
  student: Student;
  summary: AttendanceSummary;
  records: Attendance[];
}

export interface ClassAttendanceReport {
  class_info: ClassInfo;
  date: string;
  summary: AttendanceSummary;
  records: AttendanceWithStudent[];
}

export interface DailyReport {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  classes: ClassAttendanceReport[];
}

export interface DashboardStats {
  total_students: number;
  total_classes: number;
  today_attendance_rate: number;
  students_below_threshold: number;
  recent_absences: number;
  classes_today: number;
}

export interface HealthResponse {
  status: string;
  version: string;
}
