/**
 * API client for the Student Attendance Tracking System
 */

import type {
  AttendanceBulkCreate,
  AttendanceBulkResponse,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUpdate,
  ClassAttendanceReport,
  ClassAttendanceSummary,
  ClassCreate,
  ClassModel,
  ClassUpdate,
  DailyAttendanceReport,
  DashboardMetrics,
  HealthResponse,
  MessageResponse,
  Student,
  StudentAttendanceReport,
  StudentAttendanceSummary,
  StudentBelowThreshold,
  StudentCreate,
  StudentStatus,
  StudentUpdate,
  User,
  UserCreate,
  UserRole,
  UserUpdate,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Health
export async function getHealth(): Promise<HealthResponse> {
  return fetchJSON<HealthResponse>('/api/health');
}

// Users
export async function getUsers(role?: UserRole): Promise<User[]> {
  const params = role ? `?role=${role}` : '';
  return fetchJSON<User[]>(`/api/users${params}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJSON<User>('/api/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<User> {
  return fetchJSON<User>(`/api/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return fetchJSON<User>(`/api/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<MessageResponse> {
  return fetchJSON<MessageResponse>(`/api/users/${userId}`, {
    method: 'DELETE',
  });
}

// Students
export async function getStudents(filters?: {
  status?: StudentStatus;
  grade?: string;
  search?: string;
}): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.grade) params.append('grade', filters.grade);
  if (filters?.search) params.append('search', filters.search);
  const queryString = params.toString();
  return fetchJSON<Student[]>(`/api/students${queryString ? `?${queryString}` : ''}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return fetchJSON<Student>('/api/students', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getStudent(studentId: string): Promise<Student> {
  return fetchJSON<Student>(`/api/students/${studentId}`);
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  return fetchJSON<Student>(`/api/students/${studentId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(studentId: string): Promise<MessageResponse> {
  return fetchJSON<MessageResponse>(`/api/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function getStudentAttendance(
  studentId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<AttendanceRecord[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<AttendanceRecord[]>(
    `/api/students/${studentId}/attendance${queryString ? `?${queryString}` : ''}`
  );
}

export async function getStudentClasses(studentId: string): Promise<ClassModel[]> {
  return fetchJSON<ClassModel[]>(`/api/students/${studentId}/classes`);
}

// Classes
export async function getClasses(filters?: {
  teacher_id?: string;
  is_active?: boolean;
  search?: string;
}): Promise<ClassModel[]> {
  const params = new URLSearchParams();
  if (filters?.teacher_id) params.append('teacher_id', filters.teacher_id);
  if (filters?.is_active !== undefined) params.append('is_active', String(filters.is_active));
  if (filters?.search) params.append('search', filters.search);
  const queryString = params.toString();
  return fetchJSON<ClassModel[]>(`/api/classes${queryString ? `?${queryString}` : ''}`);
}

export async function createClass(data: ClassCreate): Promise<ClassModel> {
  return fetchJSON<ClassModel>('/api/classes', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getClass(classId: string): Promise<ClassModel> {
  return fetchJSON<ClassModel>(`/api/classes/${classId}`);
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<ClassModel> {
  return fetchJSON<ClassModel>(`/api/classes/${classId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteClass(classId: string): Promise<MessageResponse> {
  return fetchJSON<MessageResponse>(`/api/classes/${classId}`, {
    method: 'DELETE',
  });
}

export async function getClassStudents(classId: string): Promise<Student[]> {
  return fetchJSON<Student[]>(`/api/classes/${classId}/students`);
}

export async function enrollStudents(classId: string, studentIds: string[]): Promise<MessageResponse> {
  return fetchJSON<MessageResponse>(`/api/classes/${classId}/students`, {
    method: 'POST',
    body: JSON.stringify(studentIds),
  });
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<MessageResponse> {
  return fetchJSON<MessageResponse>(`/api/classes/${classId}/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function getClassAttendance(
  classId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<AttendanceRecord[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<AttendanceRecord[]>(
    `/api/classes/${classId}/attendance${queryString ? `?${queryString}` : ''}`
  );
}

// Attendance
export async function getAttendance(filters?: {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
}): Promise<AttendanceRecord[]> {
  const params = new URLSearchParams();
  if (filters?.student_id) params.append('student_id', filters.student_id);
  if (filters?.class_id) params.append('class_id', filters.class_id);
  if (filters?.date_from) params.append('date_from', filters.date_from);
  if (filters?.date_to) params.append('date_to', filters.date_to);
  if (filters?.status) params.append('status', filters.status);
  const queryString = params.toString();
  return fetchJSON<AttendanceRecord[]>(`/api/attendance${queryString ? `?${queryString}` : ''}`);
}

export async function bulkCreateAttendance(data: AttendanceBulkCreate): Promise<AttendanceBulkResponse> {
  return fetchJSON<AttendanceBulkResponse>('/api/attendance/bulk', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getAttendanceRecord(attendanceId: string): Promise<AttendanceRecord> {
  return fetchJSON<AttendanceRecord>(`/api/attendance/${attendanceId}`);
}

export async function updateAttendance(
  attendanceId: string,
  data: AttendanceUpdate
): Promise<AttendanceRecord> {
  return fetchJSON<AttendanceRecord>(`/api/attendance/${attendanceId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getStudentAttendanceSummary(
  studentId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<StudentAttendanceSummary> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<StudentAttendanceSummary>(
    `/api/attendance/summary/student/${studentId}${queryString ? `?${queryString}` : ''}`
  );
}

export async function getClassAttendanceSummary(
  classId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<ClassAttendanceSummary> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<ClassAttendanceSummary>(
    `/api/attendance/summary/class/${classId}${queryString ? `?${queryString}` : ''}`
  );
}

// Reports
export async function getDailyReport(date?: string): Promise<DailyAttendanceReport[]> {
  const params = date ? `?report_date=${date}` : '';
  return fetchJSON<DailyAttendanceReport[]>(`/api/reports/daily${params}`);
}

export async function getStudentReport(
  studentId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<StudentAttendanceReport> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<StudentAttendanceReport>(
    `/api/reports/student/${studentId}${queryString ? `?${queryString}` : ''}`
  );
}

export async function getClassReport(
  classId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<ClassAttendanceReport> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const queryString = params.toString();
  return fetchJSON<ClassAttendanceReport>(
    `/api/reports/class/${classId}${queryString ? `?${queryString}` : ''}`
  );
}

// Dashboard
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  return fetchJSON<DashboardMetrics>('/api/dashboard/metrics');
}

export async function getStudentsBelowThreshold(threshold?: number): Promise<StudentBelowThreshold[]> {
  const params = threshold !== undefined ? `?threshold=${threshold}` : '';
  return fetchJSON<StudentBelowThreshold[]>(`/api/dashboard/students-below-threshold${params}`);
}
