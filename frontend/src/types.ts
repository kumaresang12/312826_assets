/**
 * TypeScript types for SRAMS API
 */

// === Attendance Enums ===
export type AttendanceStatus = 'P' | 'A' | 'L' | 'HD' | 'E';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type LeaveType = 'sick' | 'personal' | 'family' | 'medical' | 'other';

// === Student Types ===
export interface Student {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  class_id: string;
  section_id: string;
  guardian_name: string;
  guardian_phone: string;
  created_at: string;
  updated_at: string;
}

export interface StudentCreate {
  admission_number: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  class_id: string;
  section_id: string;
  guardian_name: string;
  guardian_phone: string;
}

export interface StudentUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  class_id?: string;
  section_id?: string;
  guardian_name?: string;
  guardian_phone?: string;
}

// === Teacher Types ===
export interface Teacher {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  department: string;
  subject_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface TeacherCreate {
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  department: string;
  subject_ids?: string[];
}

export interface TeacherUpdate {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string | null;
  department?: string;
  subject_ids?: string[];
}

// === Class Types ===
export interface Class {
  id: string;
  name: string;
  code: string;
  created_at: string;
  updated_at: string;
}

export interface ClassCreate {
  name: string;
  code: string;
}

export interface ClassUpdate {
  name?: string;
  code?: string;
}

// === Section Types ===
export interface Section {
  id: string;
  name: string;
  class_id: string;
  created_at: string;
  updated_at: string;
}

export interface SectionCreate {
  name: string;
  class_id: string;
}

export interface SectionUpdate {
  name?: string;
  class_id?: string;
}

// === Subject Types ===
export interface Subject {
  id: string;
  name: string;
  code: string;
  created_at: string;
  updated_at: string;
}

export interface SubjectCreate {
  name: string;
  code: string;
}

export interface SubjectUpdate {
  name?: string;
  code?: string;
}

// === Attendance Types ===
export interface Attendance {
  id: string;
  student_id: string;
  subject_id: string;
  class_id: string;
  section_id: string;
  date: string;
  status: AttendanceStatus;
  remarks: string | null;
  marked_by: string;
  created_at: string;
  updated_at: string;
}

export interface AttendanceCreate {
  student_id: string;
  subject_id: string;
  class_id: string;
  section_id: string;
  date: string;
  status: AttendanceStatus;
  remarks?: string | null;
  marked_by: string;
}

export interface AttendanceBulkCreate {
  records: AttendanceCreate[];
}

export interface AttendanceUpdate {
  status?: AttendanceStatus;
  remarks?: string | null;
}

// === Leave Types ===
export interface Leave {
  id: string;
  student_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveStatus;
  reviewer_remarks: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveCreate {
  student_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface LeaveUpdate {
  status?: LeaveStatus;
  reviewer_remarks?: string | null;
}

// === Report Types ===
export interface DailyReport {
  date: string;
  total_students: number;
  present: number;
  absent: number;
  late: number;
  attendance_percentage: number;
}

export interface SubjectBreakdown {
  subject_id: string;
  subject_name: string;
  total_days: number;
  present: number;
  absent: number;
  late: number;
  attendance_percentage: number;
}

export interface StudentReport {
  student_id: string;
  student_name: string;
  total_days: number;
  present: number;
  absent: number;
  late: number;
  attendance_percentage: number;
  subject_breakdown: SubjectBreakdown[];
}

export interface ClassReport {
  class_id: string;
  class_name: string;
  total_students: number;
  average_attendance_percentage: number;
  student_reports: StudentReport[];
}

// === Query Params ===
export interface StudentFilters {
  class_id?: string;
  section_id?: string;
  search?: string;
}

export interface TeacherFilters {
  department?: string;
  search?: string;
}

export interface AttendanceFilters {
  student_id?: string;
  class_id?: string;
  section_id?: string;
  subject_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface LeaveFilters {
  student_id?: string;
  status?: LeaveStatus;
}
