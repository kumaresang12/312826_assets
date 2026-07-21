/**
 * API client for the Attendance Tracking System
 */

import type {
  Student,
  StudentCreate,
  StudentUpdate,
  StudentListResponse,
  StudentAttendanceSummary,
  ClassInfo,
  ClassCreate,
  ClassUpdate,
  ClassListResponse,
  ClassAttendanceSummary,
  AttendanceRecord,
  AttendanceCreate,
  AttendanceUpdate,
  AttendanceListResponse,
  AttendanceBulkCreate,
  AttendanceBulkResponse,
  DashboardMetrics,
  DailyAttendanceReport,
  InstitutionReport,
  UserResponse,
  EnrollmentCreate,
  HealthResponse,
  StudentStatus,
  AttendanceStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP error ${response.status}`);
  }

  return response.json();
}

// ============== HEALTH ==============

export async function healthCheck(): Promise<HealthResponse> {
  return fetchJSON(`${BASE}/api/health`);
}

// ============== DASHBOARD ==============

export async function getDashboard(): Promise<DashboardMetrics> {
  return fetchJSON(`${BASE}/api/dashboard`);
}

// ============== STUDENTS ==============

export interface StudentFilters {
  grade?: string;
  status?: StudentStatus;
  search?: string;
  page?: number;
  page_size?: number;
}

export async function getStudents(filters?: StudentFilters): Promise<StudentListResponse> {
  const params = new URLSearchParams();
  if (filters?.grade) params.append('grade', filters.grade);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.search) params.append('search', filters.search);
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.page_size) params.append('page_size', String(filters.page_size));

  const query = params.toString();
  return fetchJSON(`${BASE}/api/students${query ? `?${query}` : ''}`);
}

export async function getStudent(studentId: string): Promise<Student> {
  return fetchJSON(`${BASE}/api/students/${studentId}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return fetchJSON(`${BASE}/api/students`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  return fetchJSON(`${BASE}/api/students/${studentId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(studentId: string): Promise<{ success: boolean }> {
  return fetchJSON(`${BASE}/api/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function getStudentAttendance(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<StudentAttendanceSummary> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  const query = params.toString();
  return fetchJSON(`${BASE}/api/students/${studentId}/attendance${query ? `?${query}` : ''}`);
}

// ============== CLASSES ==============

export interface ClassFilters {
  teacher_id?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export async function getClasses(filters?: ClassFilters): Promise<ClassListResponse> {
  const params = new URLSearchParams();
  if (filters?.teacher_id) params.append('teacher_id', filters.teacher_id);
  if (filters?.is_active !== undefined) params.append('is_active', String(filters.is_active));
  if (filters?.search) params.append('search', filters.search);
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.page_size) params.append('page_size', String(filters.page_size));

  const query = params.toString();
  return fetchJSON(`${BASE}/api/classes${query ? `?${query}` : ''}`);
}

export async function getClass(classId: string): Promise<ClassInfo> {
  return fetchJSON(`${BASE}/api/classes/${classId}`);
}

export async function createClass(data: ClassCreate): Promise<ClassInfo> {
  return fetchJSON(`${BASE}/api/classes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<ClassInfo> {
  return fetchJSON(`${BASE}/api/classes/${classId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteClass(classId: string): Promise<{ success: boolean }> {
  return fetchJSON(`${BASE}/api/classes/${classId}`, {
    method: 'DELETE',
  });
}

export async function getClassStudents(classId: string): Promise<Student[]> {
  return fetchJSON(`${BASE}/api/classes/${classId}/students`);
}

export async function enrollStudents(
  classId: string,
  data: EnrollmentCreate
): Promise<{ enrolled: number; student_ids: string[] }> {
  return fetchJSON(`${BASE}/api/classes/${classId}/students`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<{ success: boolean }> {
  return fetchJSON(`${BASE}/api/classes/${classId}/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function getClassAttendance(
  classId: string,
  startDate?: string,
  endDate?: string
): Promise<ClassAttendanceSummary> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  const query = params.toString();
  return fetchJSON(`${BASE}/api/classes/${classId}/attendance${query ? `?${query}` : ''}`);
}

// ============== ATTENDANCE ==============

export interface AttendanceFilters {
  student_id?: string;
  class_id?: string;
  status?: AttendanceStatus;
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export async function getAttendanceRecords(
  filters?: AttendanceFilters
): Promise<AttendanceListResponse> {
  const params = new URLSearchParams();
  if (filters?.student_id) params.append('student_id', filters.student_id);
  if (filters?.class_id) params.append('class_id', filters.class_id);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.start_date) params.append('start_date', filters.start_date);
  if (filters?.end_date) params.append('end_date', filters.end_date);
  if (filters?.page) params.append('page', String(filters.page));
  if (filters?.page_size) params.append('page_size', String(filters.page_size));

  const query = params.toString();
  return fetchJSON(`${BASE}/api/attendance${query ? `?${query}` : ''}`);
}

export async function getAttendanceRecord(attendanceId: string): Promise<AttendanceRecord> {
  return fetchJSON(`${BASE}/api/attendance/${attendanceId}`);
}

export async function createAttendanceRecord(data: AttendanceCreate): Promise<AttendanceRecord> {
  return fetchJSON(`${BASE}/api/attendance`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAttendanceRecord(
  attendanceId: string,
  data: AttendanceUpdate
): Promise<AttendanceRecord> {
  return fetchJSON(`${BASE}/api/attendance/${attendanceId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function bulkMarkAttendance(data: AttendanceBulkCreate): Promise<AttendanceBulkResponse> {
  return fetchJSON(`${BASE}/api/attendance/bulk`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getClassDateAttendance(
  classId: string,
  date: string
): Promise<{ records: AttendanceRecord[]; class_id: string; date: string }> {
  return fetchJSON(`${BASE}/api/attendance/class/${classId}/date/${date}`);
}

// ============== REPORTS ==============

export async function getDailyReport(date?: string): Promise<DailyAttendanceReport> {
  const params = date ? `?report_date=${date}` : '';
  return fetchJSON(`${BASE}/api/reports/daily${params}`);
}

export async function getStudentReport(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<StudentAttendanceSummary> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  const query = params.toString();
  return fetchJSON(`${BASE}/api/reports/student/${studentId}${query ? `?${query}` : ''}`);
}

export async function getClassReport(
  classId: string,
  startDate?: string,
  endDate?: string
): Promise<ClassAttendanceSummary> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  const query = params.toString();
  return fetchJSON(`${BASE}/api/reports/class/${classId}${query ? `?${query}` : ''}`);
}

export async function getInstitutionReport(
  startDate: string,
  endDate: string
): Promise<InstitutionReport> {
  return fetchJSON(`${BASE}/api/reports/institution?start_date=${startDate}&end_date=${endDate}`);
}

// ============== USERS ==============

export async function getUsers(): Promise<UserResponse[]> {
  return fetchJSON(`${BASE}/api/users`);
}

export async function getUser(userId: string): Promise<UserResponse> {
  return fetchJSON(`${BASE}/api/users/${userId}`);
}
