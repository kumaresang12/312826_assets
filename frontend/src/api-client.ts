/**
 * API client for Student Attendance Tracking System.
 * Uses fetch() for all API calls.
 */

import type {
  Student,
  StudentCreate,
  StudentUpdate,
  ClassInfo,
  ClassCreate,
  ClassUpdate,
  Attendance,
  AttendanceCreate,
  AttendanceUpdate,
  BulkAttendanceRequest,
  BulkAttendanceResponse,
  User,
  UserCreate,
  UserUpdate,
  Enrollment,
  EnrollmentCreate,
  AttendanceSummary,
  DashboardStats,
  StudentAttendanceReport,
  ClassAttendanceReport,
  DailyReport,
  HealthResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `HTTP error ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Health
export async function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/api/health");
}

// Dashboard
export async function getDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>("/api/dashboard/stats");
}

// Users
export async function getUsers(): Promise<User[]> {
  return request<User[]>("/api/users");
}

export async function createUser(data: UserCreate): Promise<User> {
  return request<User>("/api/users", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<User> {
  return request<User>(`/api/users/${userId}`);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return request<User>(`/api/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return request<void>(`/api/users/${userId}`, {
    method: "DELETE",
  });
}

// Students
export interface StudentFilters {
  search?: string;
  status?: string;
  grade?: string;
  class_id?: string;
}

export async function getStudents(filters?: StudentFilters): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.append("search", filters.search);
  if (filters?.status) params.append("status", filters.status);
  if (filters?.grade) params.append("grade", filters.grade);
  if (filters?.class_id) params.append("class_id", filters.class_id);

  const query = params.toString();
  return request<Student[]>(`/api/students${query ? `?${query}` : ""}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return request<Student>("/api/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getStudent(studentId: string): Promise<Student> {
  return request<Student>(`/api/students/${studentId}`);
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  return request<Student>(`/api/students/${studentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(studentId: string): Promise<void> {
  return request<void>(`/api/students/${studentId}`, {
    method: "DELETE",
  });
}

export interface DateRangeFilters {
  date_from?: string;
  date_to?: string;
}

export async function getStudentAttendance(
  studentId: string,
  filters?: DateRangeFilters
): Promise<StudentAttendanceReport> {
  const params = new URLSearchParams();
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);

  const query = params.toString();
  return request<StudentAttendanceReport>(
    `/api/students/${studentId}/attendance${query ? `?${query}` : ""}`
  );
}

export async function getStudentEnrollments(studentId: string): Promise<Enrollment[]> {
  return request<Enrollment[]>(`/api/students/${studentId}/enrollments`);
}

// Classes
export interface ClassFilters {
  search?: string;
  teacher_id?: string;
  is_active?: boolean;
}

export async function getClasses(filters?: ClassFilters): Promise<ClassInfo[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.append("search", filters.search);
  if (filters?.teacher_id) params.append("teacher_id", filters.teacher_id);
  if (filters?.is_active !== undefined) params.append("is_active", String(filters.is_active));

  const query = params.toString();
  return request<ClassInfo[]>(`/api/classes${query ? `?${query}` : ""}`);
}

export async function createClass(data: ClassCreate): Promise<ClassInfo> {
  return request<ClassInfo>("/api/classes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getClass(classId: string): Promise<ClassInfo> {
  return request<ClassInfo>(`/api/classes/${classId}`);
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<ClassInfo> {
  return request<ClassInfo>(`/api/classes/${classId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteClass(classId: string): Promise<void> {
  return request<void>(`/api/classes/${classId}`, {
    method: "DELETE",
  });
}

export async function getClassStudents(classId: string): Promise<Student[]> {
  return request<Student[]>(`/api/classes/${classId}/students`);
}

export async function enrollStudent(classId: string, data: EnrollmentCreate): Promise<Enrollment> {
  return request<Enrollment>(`/api/classes/${classId}/students`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeStudentFromClass(classId: string, studentId: string): Promise<void> {
  return request<void>(`/api/classes/${classId}/students/${studentId}`, {
    method: "DELETE",
  });
}

export async function getClassAttendance(
  classId: string,
  attendanceDate: string
): Promise<ClassAttendanceReport> {
  return request<ClassAttendanceReport>(
    `/api/classes/${classId}/attendance?attendance_date=${attendanceDate}`
  );
}

// Attendance
export interface AttendanceFilters {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
}

export async function getAttendanceRecords(filters?: AttendanceFilters): Promise<Attendance[]> {
  const params = new URLSearchParams();
  if (filters?.class_id) params.append("class_id", filters.class_id);
  if (filters?.student_id) params.append("student_id", filters.student_id);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);
  if (filters?.status) params.append("status", filters.status);

  const query = params.toString();
  return request<Attendance[]>(`/api/attendance${query ? `?${query}` : ""}`);
}

export async function createAttendance(data: AttendanceCreate): Promise<Attendance> {
  return request<Attendance>("/api/attendance", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttendance(attendanceId: string): Promise<Attendance> {
  return request<Attendance>(`/api/attendance/${attendanceId}`);
}

export async function updateAttendance(
  attendanceId: string,
  data: AttendanceUpdate
): Promise<Attendance> {
  return request<Attendance>(`/api/attendance/${attendanceId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function bulkMarkAttendance(data: BulkAttendanceRequest): Promise<BulkAttendanceResponse> {
  return request<BulkAttendanceResponse>("/api/attendance/bulk", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttendanceSummary(filters?: AttendanceFilters): Promise<AttendanceSummary> {
  const params = new URLSearchParams();
  if (filters?.class_id) params.append("class_id", filters.class_id);
  if (filters?.student_id) params.append("student_id", filters.student_id);
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);

  const query = params.toString();
  return request<AttendanceSummary>(`/api/attendance/summary${query ? `?${query}` : ""}`);
}

// Reports
export async function getDailyReport(reportDate: string): Promise<DailyReport> {
  return request<DailyReport>(`/api/reports/daily?report_date=${reportDate}`);
}

export async function getStudentReport(
  studentId: string,
  filters?: DateRangeFilters
): Promise<StudentAttendanceReport> {
  const params = new URLSearchParams();
  if (filters?.date_from) params.append("date_from", filters.date_from);
  if (filters?.date_to) params.append("date_to", filters.date_to);

  const query = params.toString();
  return request<StudentAttendanceReport>(
    `/api/reports/student/${studentId}${query ? `?${query}` : ""}`
  );
}

export async function getClassReport(
  classId: string,
  reportDate: string
): Promise<ClassAttendanceReport> {
  return request<ClassAttendanceReport>(`/api/reports/class/${classId}?report_date=${reportDate}`);
}
