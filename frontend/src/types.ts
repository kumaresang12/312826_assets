// Enums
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

export interface UserCreate {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: UserRole;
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
  status?: StudentStatus;
}

export interface StudentUpdate {
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  grade?: string;
  date_of_birth?: string;
  status?: StudentStatus;
}

// Teacher types
export interface Teacher {
  id: string;
  user_id: string | null;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherCreate {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department?: string;
}

// Schedule types
export interface ScheduleSession {
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface Schedule {
  timezone: string;
  sessions: ScheduleSession[];
}

// Class types
export interface ClassInfo {
  id: string;
  class_code: string;
  name: string;
  subject: string | null;
  description: string | null;
  room: string | null;
  max_students: number;
  teacher_id: string | null;
  schedule: Schedule | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassWithTeacher extends ClassInfo {
  teacher: Teacher | null;
}

export interface ClassCreate {
  class_code: string;
  name: string;
  subject?: string;
  description?: string;
  room?: string;
  max_students?: number;
  teacher_id?: string;
  schedule?: Schedule;
}

export interface ClassUpdate {
  class_code?: string;
  name?: string;
  subject?: string;
  description?: string;
  room?: string;
  max_students?: number;
  teacher_id?: string;
  schedule?: Schedule;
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
  student: Student | null;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export interface BulkAttendanceCreate {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

// Report types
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
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendance_rate: number;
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
  by_class: ClassAttendanceReport[];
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

export interface AtRiskStudent {
  student: Student;
  summary: AttendanceSummary;
}

export interface AtRiskReport {
  threshold: number;
  students: AtRiskStudent[];
}
