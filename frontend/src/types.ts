/**
 * TypeScript types for the Student Attendance Tracking Application
 */

// Enums
export type UserRole = "teacher" | "admin";
export type AttendanceStatus = "present" | "absent" | "late" | "excused";

// User types
export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data: User | null;
  message: string;
  token: string | null;
}

// Student types
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  name?: string;
  email: string | null;
  is_active?: boolean;
  created_at?: string;
}

export interface StudentCreate {
  student_id: string;
  first_name: string;
  last_name: string;
  email?: string;
}

export interface StudentUpdate {
  student_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  is_active?: boolean;
}

// Class types
export interface Class {
  id: string;
  name: string;
  grade: string;
  section: string | null;
  academic_year: string;
  is_active?: boolean;
  student_count?: number;
  created_at?: string;
}

export interface ClassCreate {
  name: string;
  grade: string;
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

// Attendance types
export interface AttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}

export interface AttendanceCreate {
  class_id: string;
  date: string;
  records: AttendanceRecord[];
}

export interface AttendanceUpdate {
  records: AttendanceRecord[];
}

export interface AttendanceResponse {
  student_id: string;
  student_name: string;
  student_school_id: string;
  status: AttendanceStatus | null;
  notes: string | null;
}

export interface ClassAttendanceResponse {
  class_id: string;
  class_name: string;
  date: string;
  records: AttendanceResponse[];
  is_edit_mode: boolean;
}

// Analytics types
export interface SummaryStats {
  total_students: number;
  todays_attendance_pct: number;
  weekly_average_pct: number;
  monthly_average_pct: number;
}

export interface TrendDataPoint {
  date: string;
  attendance_pct: number;
  total_students: number;
  present_count: number;
}

export interface ClassComparisonData {
  class_id: string;
  class_name: string;
  attendance_pct: number;
  total_students: number;
}

export interface LowAttendanceStudent {
  student_id: string;
  student_school_id: string;
  student_name: string;
  attendance_pct: number;
  total_days: number;
  present_days: number;
}

export interface DetailedAttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  student_school_id: string;
  class_id: string;
  class_name: string;
  date: string;
  status: AttendanceStatus;
  marked_by_name: string;
}

export interface PaginatedRecords {
  records: DetailedAttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  timestamp?: string;
}

// Assignment types
export interface ClassStudentAssignment {
  student_ids: string[];
}

export interface ClassTeacherAssignment {
  user_id: string;
}
