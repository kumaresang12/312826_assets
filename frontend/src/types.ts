// User types
export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserLogin {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User | null;
  token: string | null;
}

// Class types
export interface Class {
  id: string;
  name: string;
  grade: string | null;
  section: string | null;
  academic_year: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  grade?: string;
  section?: string;
  academic_year: string;
}

export interface ClassUpdate {
  name?: string;
  grade?: string;
  section?: string;
  academic_year?: string;
  is_active?: boolean;
}

export interface ClassWithStudents extends Class {
  students: Student[];
  teachers: User[];
}

// Student types
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  class_id: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  class_id?: string;
  parent_phone?: string;
  parent_email?: string;
}

export interface StudentUpdate {
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  class_id?: string;
  parent_phone?: string;
  parent_email?: string;
  is_active?: boolean;
}

export interface StudentWithClass extends Student {
  class_info: Class | null;
}

// Attendance types
export type AttendanceStatus = 'P' | 'A' | 'L' | 'E';

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
  notes?: string | null;
}

export interface AttendanceSubmit {
  class_id: string;
  date: string;
  records: AttendanceRecordInput[];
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

export interface AttendanceRecordWithStudent extends AttendanceRecord {
  student: Student | null;
}

export interface DailyAttendance {
  class_id: string;
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  records: AttendanceRecordWithStudent[];
}

export interface AttendanceSubmitResponse {
  success: boolean;
  message: string;
  data: {
    classId: string;
    date: string;
    totalStudents: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
  } | null;
}

export interface StudentAttendanceHistory {
  student: Student;
  records: AttendanceRecord[];
  total_days: number;
  present_days: number;
  absent_days: number;
  late_days: number;
  excused_days: number;
  attendance_percentage: number;
}

export interface StudentSummary {
  student_id: string;
  student_name: string;
  total_days: number;
  present_days: number;
  attendance_percentage: number;
}

export interface ClassAttendanceReport {
  class_info: Class;
  start_date: string;
  end_date: string;
  total_days: number;
  average_attendance_percentage: number;
  student_summaries: StudentSummary[];
}

// Pagination types
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// Generic response types
export interface MessageResponse {
  success: boolean;
  message: string;
}

// Teacher-Class assignment
export interface TeacherClassCreate {
  user_id: string;
  class_id: string;
}

// CSV Export
export interface ExportResponse {
  filename: string;
  content: string;
  content_type: string;
}
