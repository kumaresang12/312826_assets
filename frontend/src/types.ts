// User types
export type UserRole = 'teacher' | 'admin' | 'both';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar_url: string | null;
  current_role: 'teacher' | 'admin';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
  message?: string;
}

// Class types
export interface Class {
  id: string;
  name: string;
  grade: string;
  section: string | null;
  academic_year: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  grade: string;
  section?: string;
  academic_year: string;
}

// Student types
export type Gender = 'male' | 'female' | 'other';

export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  class_id: string;
  class_name?: string;
  date_of_birth: string | null;
  gender: Gender | null;
  address: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  class_id: string;
  date_of_birth?: string;
  gender?: Gender;
  address?: string;
  guardian_name?: string;
  guardian_phone?: string;
  photo_url?: string;
}

export interface StudentUpdate {
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  class_id?: string;
  date_of_birth?: string;
  gender?: Gender;
  address?: string;
  guardian_name?: string;
  guardian_phone?: string;
  photo_url?: string;
  is_active?: boolean;
}

// Attendance types
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Attendance {
  id: string;
  student_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  marked_by: string;
  created_at: string;
  updated_at: string;
  student_name?: string;
  student_photo?: string;
  student_code?: string;
  class_name?: string;
}

export interface AttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface AttendanceBulkCreate {
  class_id: string;
  date: string;
  records: AttendanceRecord[];
}

export interface RosterStudent {
  student_id: string;
  student_code: string;
  name: string;
  photo_url: string | null;
  status: AttendanceStatus | null;
  notes: string | null;
  attendance_id: string | null;
}

export interface ClassAttendanceData {
  class_id: string;
  class_name: string;
  date: string;
  roster: RosterStudent[];
}

// Dashboard types
export interface TeacherDashboard {
  total_students: number;
  classes_count: number;
  today_present: number;
  today_absent: number;
  today_late: number;
  today_excused: number;
  attendance_rate: number;
  recent_activity: RecentActivity[];
}

export interface AdminDashboard {
  total_students: number;
  total_teachers: number;
  total_classes: number;
  today_present: number;
  today_absent: number;
  today_late: number;
  today_excused: number;
  attendance_rate: number;
  class_attendance: ClassAttendanceStats[];
}

export interface RecentActivity {
  id: string;
  student_name: string;
  status: AttendanceStatus;
  date: string;
  class_id: string;
}

export interface ClassAttendanceStats {
  class_id: string;
  class_name: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

export interface TrendData {
  date: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

// Report types
export interface ReportSummary {
  total_records: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
  by_class: ClassAttendanceStats[];
  by_date: DateAttendanceStats[];
}

export interface DateAttendanceStats {
  date: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

// Settings types
export interface Setting {
  id: string;
  key: string;
  value: string;
  description: string | null;
  updated_by: string | null;
  updated_at: string;
}

// User management types
export interface UserCreate {
  email: string;
  name: string;
  password: string;
  role: UserRole;
  avatar_url?: string;
}

export interface UserUpdate {
  email?: string;
  name?: string;
  password?: string;
  role?: UserRole;
  avatar_url?: string;
  is_active?: boolean;
}

// API types
export interface Pagination {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: Pagination;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

// Student attendance history
export interface StudentAttendanceHistory {
  student: {
    id: string;
    student_id: string;
    name: string;
    class_id: string;
  };
  records: Attendance[];
  stats: {
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
    rate: number;
  };
}
