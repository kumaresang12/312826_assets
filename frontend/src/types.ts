// Enums
export type UserRole = "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED" | "TRANSFERRED";
export type EnrollmentStatus = "ACTIVE" | "DROPPED" | "COMPLETED";

// User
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

// Student
export interface Student {
  id: string;
  user_id: string | null;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  grade: string | null;
  date_of_birth: string | null;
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
  grade?: string;
  date_of_birth?: string;
  enrollment_date?: string;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  grade?: string;
  status?: StudentStatus;
}

// Class
export interface ScheduleSession {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface ClassSchedule {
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
  teacher_id: string | null;
  teacher_name: string | null;
  schedule: ClassSchedule | null;
  max_students: number;
  is_active: boolean;
  enrolled_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  class_code: string;
  name: string;
  subject?: string;
  description?: string;
  room?: string;
  teacher_id?: string;
  schedule?: ClassSchedule;
  max_students?: number;
}

export interface ClassUpdate {
  name?: string;
  subject?: string;
  description?: string;
  room?: string;
  teacher_id?: string;
  schedule?: ClassSchedule;
  max_students?: number;
  is_active?: boolean;
}

// Enrollment
export interface EnrolledStudent {
  enrollment_id: string;
  student_id: string;
  student_code: string;
  first_name: string;
  last_name: string;
  email: string;
  grade: string | null;
  enrolled_at: string;
}

export interface EnrollmentCreate {
  student_id: string;
  class_id: string;
}

// Attendance
export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface AttendanceCreate {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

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
  marked_at: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface BulkAttendanceResponse {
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

// Summary & Reports
export interface AttendanceSummary {
  total_records: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
}

export interface DailyReport {
  date: string;
  total_classes: number;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
  class_breakdown: ClassBreakdown[];
}

export interface ClassBreakdown {
  class_id: string;
  class_name: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface StudentReport {
  student: Student;
  summary: AttendanceSummary;
  records: AttendanceRecord[];
}

export interface ClassReport {
  class_info: Class;
  summary: AttendanceSummary;
  daily_breakdown: DailyBreakdown[];
  student_breakdown: StudentBreakdown[];
}

export interface DailyBreakdown {
  date: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface StudentBreakdown {
  student_id: string;
  student_name: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

// Dashboard
export interface DashboardStats {
  total_students: number;
  total_classes: number;
  total_teachers: number;
  today_attendance_rate: number;
  week_attendance_rate: number;
  month_attendance_rate: number;
  classes_with_attendance_today: number;
  total_classes_today: number;
  students_below_threshold: number;
  threshold_percentage: number;
}

export interface TeacherDashboard {
  teacher_id: string;
  teacher_name: string;
  today_classes: TeacherClass[];
  pending_attendance: PendingClass[];
  recent_attendance: AttendanceRecord[];
}

export interface TeacherClass {
  class_id: string;
  class_name: string;
  subject: string | null;
  room: string | null;
  enrolled_count: number;
}

export interface PendingClass {
  class_id: string;
  class_name: string;
  subject: string | null;
  enrolled_count: number;
}

// Pagination
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
