/**
 * TypeScript interfaces for the Daily Attendance System
 */

// Enums as string literal unions
export type UserRole = 'admin' | 'faculty' | 'dept_head';
export type AttendanceStatus = 'present' | 'absent';
export type EnrollmentStatus = 'active' | 'dropped' | 'completed';
export type AuditAction = 'create' | 'update' | 'delete';

// Department
export interface Department {
  department_id: string;
  code: string;
  name: string;
  created_at: string;
  updated_at: string;
}

// Course
export interface Course {
  course_id: string;
  code: string;
  name: string;
  credits: number;
  department_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CourseWithDepartment extends Course {
  department_name: string;
  department_code: string;
}

// Section
export interface Section {
  section_id: string;
  course_id: string;
  name: string;
  academic_year: string;
  semester: string;
  capacity: number;
  created_at: string;
  updated_at: string;
}

export interface SectionWithCourse extends Section {
  course_code: string;
  course_name: string;
  department_id: string;
  department_name: string;
}

// Student
export interface Student {
  student_id: string;
  roll_number: string;
  first_name: string;
  last_name: string;
  email: string;
  department_id: string;
  enrollment_year: number;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentWithDepartment extends Student {
  department_name: string;
  department_code: string;
}

// User
export interface User {
  user_id: string;
  email: string;
  role: UserRole;
  department_id: string | null;
  first_name: string;
  last_name: string;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface CurrentUser {
  user_id: string;
  email: string;
  role: UserRole;
  first_name: string;
  last_name: string;
  department_id: string | null;
  department_name: string | null;
}

// Attendance
export interface AttendanceRecord {
  attendance_id: string;
  section_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  marked_by: string;
  marked_at: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecordInput {
  student_id: string;
  status: AttendanceStatus;
}

export interface AttendanceSubmission {
  course_id: string;
  section_id: string;
  date: string;
  records: AttendanceRecordInput[];
}

export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  percentage: number;
}

export interface AttendanceSubmissionResponse {
  success: boolean;
  attendance_id: string;
  summary: AttendanceSummary;
  timestamp: string;
}

// Reports
export interface DailyAttendanceReport {
  date: string;
  section_id: string;
  section_name: string;
  course_code: string;
  course_name: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  attendance_percentage: number;
}

export interface StudentAttendanceReport {
  student_id: string;
  roll_number: string;
  student_name: string;
  total_classes: number;
  present_count: number;
  absent_count: number;
  attendance_percentage: number;
  is_below_threshold: boolean;
}

export interface CourseAttendanceReport {
  course_id: string;
  course_code: string;
  course_name: string;
  section_id: string;
  section_name: string;
  total_classes: number;
  average_attendance: number;
  students_below_threshold: number;
}

export interface DepartmentSummaryReport {
  department_id: string;
  department_code: string;
  department_name: string;
  total_courses: number;
  total_students: number;
  average_attendance: number;
  students_below_threshold: number;
}

export interface LowAttendanceStudent {
  student_id: string;
  roll_number: string;
  student_name: string;
  department_name: string;
  course_code: string;
  section_name: string;
  attendance_percentage: number;
  total_classes: number;
  present_count: number;
}

// Analytics
export interface AttendanceTrendPoint {
  date: string;
  attendance_percentage: number;
  total_students: number;
  present_count: number;
}

export interface DepartmentComparison {
  department_id: string;
  department_code: string;
  department_name: string;
  attendance_percentage: number;
}

export interface AnalyticsSummary {
  total_classes: number;
  average_attendance_percentage: number;
  total_students: number;
  students_below_threshold: number;
  present_distribution: number;
  absent_distribution: number;
}

// Response wrappers
export interface StudentListResponse {
  students: StudentWithDepartment[];
  total: number;
}

export interface CourseListResponse {
  courses: CourseWithDepartment[];
}

export interface SectionListResponse {
  sections: SectionWithCourse[];
}

export interface DepartmentListResponse {
  departments: Department[];
}

export interface HealthResponse {
  status: string;
  timestamp: string;
}

// Attendance marking state
export interface StudentAttendanceState {
  student_id: string;
  status: AttendanceStatus | null;
}
