/**
 * TypeScript interfaces for Student Attendance Tracker
 */

// Attendance status enum
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'UNMARKED';

// Student model
export interface Student {
  id: string;
  student_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  enrollment_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Create student input
export interface StudentCreate {
  first_name: string;
  last_name: string;
  email?: string | null;
  student_id: string;
}

// Update student input
export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string | null;
}

// Attendance model
export interface Attendance {
  id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  created_at: string;
  updated_at: string;
}

// Create attendance input
export interface AttendanceCreate {
  student_id: string;
  date: string;
  status: AttendanceStatus;
}

// Bulk attendance record
export interface AttendanceBulkRecord {
  student_id: string;
  status: AttendanceStatus;
}

// Bulk attendance input
export interface AttendanceBulkCreate {
  date: string;
  records: AttendanceBulkRecord[];
}

// API Error detail
export interface ErrorDetail {
  field: string;
  message: string;
}

// API Error info
export interface ErrorInfo {
  code: string;
  message: string;
  details?: ErrorDetail[];
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ErrorInfo;
  timestamp: string;
}

// Attendance summary for display
export interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  unmarked: number;
}
