export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'TEACHER' | 'ADMIN' | 'OFFICE_STAFF' | 'SUBSTITUTE';
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const USER_ROLE_OPTIONS = ['TEACHER', 'ADMIN', 'OFFICE_STAFF', 'SUBSTITUTE'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export interface Student {
  id: string;
  enrollment_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  grade_level: string;
  parent_name: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  emergency_contact: string | null;
  photo_url: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  enrollment_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  grade_level: string;
  parent_name: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  emergency_contact: string | null;
  photo_url: string | null;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string | null;
  grade_level?: string;
  parent_name?: string | null;
  parent_phone?: string | null;
  parent_email?: string | null;
  emergency_contact?: string | null;
  photo_url?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface StudentList {
  items: Student[];
  total: number;
  page: number;
  page_size: number;
}

export interface StudentListParams {
  search?: string;
  grade_level?: string;
  class_id?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  page?: number;
  page_size?: number;
}

export const STUDENT_STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'] as const;
export type StudentStatus = typeof STUDENT_STATUS_OPTIONS[number];

export interface Class {
  id: string;
  name: string;
  grade_level: string;
  academic_year: string;
  room_number: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  grade_level: string;
  academic_year: string;
  room_number: string | null;
  teacher_id: string | null;
}

export interface ClassUpdate {
  name?: string;
  room_number?: string | null;
  teacher_id?: string | null;
}

export interface ClassList {
  items: Class[];
  total: number;
  page: number;
  page_size: number;
}

export interface ClassListParams {
  search?: string;
  grade_level?: string;
  academic_year?: string;
  teacher_id?: string;
  page?: number;
  page_size?: number;
}

export interface ClassWithRoster {
  id: string;
  name: string;
  grade_level: string;
  academic_year: string;
  room_number: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  students: Student[];
  created_at: string;
  updated_at: string;
}

export interface ClassRoster {
  id: string;
  class_id: string;
  student_id: string;
  enrolled_at: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  student_name: string;
  class_id: string;
  class_name: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'SICK';
  notes: string | null;
  marked_by: string | null;
  marked_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceCreate {
  student_id: string;
  class_id: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'SICK';
  notes: string | null;
}

export interface AttendanceUpdate {
  status?: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'SICK';
  notes?: string | null;
}

export interface AttendanceList {
  items: Attendance[];
  total: number;
  page: number;
  page_size: number;
}

export interface AttendanceListParams {
  class_id?: string;
  student_id?: string;
  date?: string;
  date_from?: string;
  date_to?: string;
  status?: string[];
  page?: number;
  page_size?: number;
}

export const ATTENDANCE_STATUS_OPTIONS = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'SICK'] as const;
export type AttendanceStatus = typeof ATTENDANCE_STATUS_OPTIONS[number];

export interface DailyReport {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  sick: number;
  attendance_rate: number;
  classes: ClassAttendanceSummary[];
}

export interface ClassAttendanceSummary {
  class_id: string;
  class_name: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  sick: number;
  attendance_rate: number;
}

export interface StudentReport {
  student: Student;
  period: {
    from: string;
    to: string;
  };
  total_days: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  sick: number;
  attendance_rate: number;
  recent_records: Attendance[];
}

export interface BulkAttendanceRequest {
  records: AttendanceCreate[];
}

export interface BulkAttendanceResponse {
  created: number;
  records: Attendance[];
}