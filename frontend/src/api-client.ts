/**
 * API client for Student Attendance Tracker
 */

import type {
  Teacher,
  TeacherLogin,
  AuthResponse,
  ClassCreate,
  ClassUpdate,
  ClassWithStats,
  StudentCreate,
  StudentUpdate,
  Student,
  StudentAttendanceHistory,
  AttendanceMarkRequest,
  AttendanceMarkAllRequest,
  AttendanceForDate,
  AttendanceRecord,
  StudentAttendanceRecord,
  TrendReport,
  AtRiskReport,
  CSVImportResult,
} from './types';

// Base URL for API calls - uses Vite's BASE_URL
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper for handling API responses
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }
  return response.json();
}

// ----- Authentication -----

export async function login(credentials: TeacherLogin): Promise<AuthResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  return handleResponse<AuthResponse>(response);
}

export async function logout(): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
  });
  return handleResponse<{ success: boolean }>(response);
}

export async function getCurrentUser(): Promise<Teacher> {
  const response = await fetch(`${BASE}/api/auth/me`);
  return handleResponse<Teacher>(response);
}

// ----- Classes -----

export async function getClasses(includeArchived = false): Promise<ClassWithStats[]> {
  const params = new URLSearchParams();
  if (includeArchived) params.set('include_archived', 'true');
  
  const response = await fetch(`${BASE}/api/classes?${params}`);
  return handleResponse<ClassWithStats[]>(response);
}

export async function getClass(classId: string): Promise<ClassWithStats> {
  const response = await fetch(`${BASE}/api/classes/${classId}`);
  return handleResponse<ClassWithStats>(response);
}

export async function createClass(data: ClassCreate): Promise<ClassWithStats> {
  const response = await fetch(`${BASE}/api/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<ClassWithStats>(response);
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<ClassWithStats> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<ClassWithStats>(response);
}

export async function deleteClass(classId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'DELETE',
  });
  return handleResponse<{ success: boolean }>(response);
}

// ----- Students -----

export async function getStudents(classId: string, includeInactive = false): Promise<Student[]> {
  const params = new URLSearchParams();
  if (includeInactive) params.set('include_inactive', 'true');
  
  const response = await fetch(`${BASE}/api/classes/${classId}/students?${params}`);
  return handleResponse<Student[]>(response);
}

export async function addStudent(classId: string, data: StudentCreate): Promise<Student> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<Student>(response);
}

export async function importStudentsCSV(classId: string, file: File): Promise<CSVImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await fetch(`${BASE}/api/classes/${classId}/students/bulk`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse<CSVImportResult>(response);
}

export async function getStudent(studentId: string): Promise<StudentAttendanceHistory> {
  const response = await fetch(`${BASE}/api/students/${studentId}`);
  return handleResponse<StudentAttendanceHistory>(response);
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<Student>(response);
}

export async function deleteStudent(studentId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'DELETE',
  });
  return handleResponse<{ success: boolean }>(response);
}

// ----- Attendance -----

export async function getAttendance(classId: string, date?: string): Promise<AttendanceForDate> {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  
  const response = await fetch(`${BASE}/api/classes/${classId}/attendance?${params}`);
  return handleResponse<AttendanceForDate>(response);
}

export async function markAttendance(
  classId: string,
  data: AttendanceMarkRequest,
  date?: string
): Promise<AttendanceRecord> {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  
  const response = await fetch(`${BASE}/api/classes/${classId}/attendance?${params}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<AttendanceRecord>(response);
}

export async function markAllAttendance(
  classId: string,
  data: AttendanceMarkAllRequest
): Promise<{ success: boolean; marked: number }> {
  const response = await fetch(`${BASE}/api/classes/${classId}/attendance/mark-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ success: boolean; marked: number }>(response);
}

export async function getStudentAttendanceHistory(
  studentId: string,
  start?: string,
  end?: string
): Promise<StudentAttendanceRecord[]> {
  const params = new URLSearchParams();
  if (start) params.set('start', start);
  if (end) params.set('end', end);
  
  const response = await fetch(`${BASE}/api/students/${studentId}/attendance?${params}`);
  return handleResponse<StudentAttendanceRecord[]>(response);
}

// ----- Reports -----

export async function getTrends(
  classId: string,
  period: 'weekly' | 'monthly' = 'weekly'
): Promise<TrendReport> {
  const response = await fetch(`${BASE}/api/classes/${classId}/reports/trends?period=${period}`);
  return handleResponse<TrendReport>(response);
}

export async function getAtRiskStudents(
  classId: string,
  threshold = 80
): Promise<AtRiskReport> {
  const response = await fetch(`${BASE}/api/classes/${classId}/reports/at-risk?threshold=${threshold}`);
  return handleResponse<AtRiskReport>(response);
}
