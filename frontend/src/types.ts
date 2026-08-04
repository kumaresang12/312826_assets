/**
 * TypeScript types for STU Student Attendance System
 */

// Enums
export type TeacherStatus = 'ACTIVE' | 'INACTIVE';
export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'TRANSFERRED';
export type AttendanceRecordStatus = 'DRAFT' | 'SUBMITTED';
export type AttendanceEntryStatus = 'PRESENT' | 'ABSENT' | 'UNMARKED';
export type AttendanceDisplayStatus = 'COMPLETE' | 'PENDING' | 'DRAFT';

// Teacher
export interface Teacher {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: TeacherStatus;
  createdAt: string;
  updatedAt: string;
}

// Login
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  teacher: Teacher;
}

export interface SessionResponse {
  success: boolean;
  teacher: Teacher;
}

// Student
export interface Student {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  status: StudentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudentListItem {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
}

// Classroom
export interface Classroom {
  id: string;
  name: string;
  gradeLevel: string;
  academicYear: string;
  createdAt: string;
}

export interface ClassroomWithStatus {
  id: string;
  name: string;
  gradeLevel: string;
  academicYear: string;
  studentCount: number;
  attendanceStatus: AttendanceDisplayStatus;
  createdAt: string;
}

export interface ClassroomDetail {
  id: string;
  name: string;
  gradeLevel: string;
  academicYear: string;
  studentCount: number;
  createdAt: string;
}

// Attendance
export interface AttendanceEntryInput {
  studentId: string;
  status: AttendanceEntryStatus;
}

export interface CreateAttendanceRequest {
  date: string;
  records: AttendanceEntryInput[];
}

export interface AttendanceEntryWithStudent {
  id: string;
  studentId: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  status: AttendanceEntryStatus;
  markedAt: string | null;
}

export interface AttendanceRecordDetail {
  attendanceId: string;
  classroomId: string;
  date: string;
  submittedAt: string | null;
  submittedBy: string | null;
  submittedByName: string | null;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  unmarkedCount: number;
  status: AttendanceRecordStatus;
  entries: AttendanceEntryWithStudent[];
}

export interface AttendanceSubmitResponse {
  success: boolean;
  data: {
    attendanceId: string;
    classroomId: string;
    date: string;
    submittedAt: string | null;
    submittedBy: string;
    totalStudents: number;
    presentCount: number;
    absentCount: number;
    status: string;
  };
}

export interface AttendanceHistoryItem {
  attendanceId: string;
  date: string;
  submittedAt: string | null;
  submittedByName: string | null;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  status: AttendanceRecordStatus;
}

export interface AttendanceHistoryResponse {
  success: boolean;
  data: AttendanceHistoryItem[];
}

// Generic responses
export interface SuccessResponse {
  success: boolean;
  message?: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
}
