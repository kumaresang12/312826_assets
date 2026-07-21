/**
 * TypeScript interfaces for the Attendance Tracking System API
 */

// Enums as string literal unions
export type UserRole = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED" | "TRANSFERRED";
export type EnrollmentStatus = "ACTIVE" | "DROPPED" | "COMPLETED";

// User interfaces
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

// Student interfaces
export interface Student {
  id: string;
  user_id: string | null;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  date_of_birth: string | null;
  grade: string | null;
  enrollment_date: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  grade?: string;
  status?: StudentStatus;
  enrollment_date?: string;
}

export interface StudentUpdate {
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  grade?: string;
  status?: StudentStatus;
}

export interface StudentSummary {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface StudentWithClasses extends Student {
  classes: ClassSummary[];
  attendance_rate: number | null;
}

// Class interfaces
export interface ScheduleSession {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface Schedule {
  timezone: string;
  sessions: ScheduleSession[];
}

export interface Class {
  id: string;
  class_code: string;
  name: string;
  subject: string | null;
  description: string | null;
  room: string | null;
  schedule: Schedule | null;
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
  schedule?: Schedule;
  teacher_id?: string;
  max_students?: number;
}

export interface ClassUpdate {
  class_code?: string;
  name?: string;
  subject?: string;
  description?: string;
  room?: string;
  schedule?: Schedule;
  teacher_id?: string;
  max_students?: number;
  is_active?: boolean;
}

export interface ClassSummary {
  id: string;
  class_code: string;
  name: string;
  subject: string | null;
}

export interface ClassWithStudents extends Class {
  students: StudentSummary[];
  attendance_rate: number | null;
}

// Enrollment interfaces
export interface Enrollment {
  id: string;
  student_id: string;
  class_id: string;
  enrolled_at: string;
  status: EnrollmentStatus;
}

export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
}

// Attendance interfaces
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

export interface AttendanceWithDetails extends Attendance {
  student_name: string;
  class_name: string;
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

// Report interfaces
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
  start_date: string;
  end_date: string;
  summary: AttendanceSummary;
  records: AttendanceWithDetails[];
}

export interface ClassAttendanceReport {
  class_info: Class;
  start_date: string;
  end_date: string;
  summary: AttendanceSummary;
  student_summaries: StudentAttendanceSummary[];
}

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

export interface DailyReport {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  classes: ClassDailyReport[];
}

export interface ClassDailyReport {
  class_id: string;
  class_name: string;
  total_classes: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
}

// Dashboard interfaces
export interface DashboardMetrics {
  total_students: number;
  total_classes: number;
  today_attendance_rate: number;
  weekly_attendance_rate: number;
  students_below_threshold: number;
  pending_attendance_classes: number;
}
