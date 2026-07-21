/**
 * API client for the Attendance Tracking System
 */

import type {
  User,
  UserCreate,
  UserUpdate,
  Student,
  StudentCreate,
  StudentUpdate,
  StudentWithClasses,
  StudentSummary,
  Class,
  ClassCreate,
  ClassUpdate,
  ClassWithStudents,
  Enrollment,
  EnrollmentCreate,
  Attendance,
  AttendanceCreate,
  AttendanceUpdate,
  AttendanceWithDetails,
  BulkAttendanceRequest,
  BulkAttendanceResponse,
  AttendanceSummary,
  StudentAttendanceReport,
  ClassAttendanceReport,
  DailyReport,
  DashboardMetrics,
} from "./types";

// Base URL for API calls - uses the Vite base path
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/**
 * Generic fetch wrapper with error handling
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `HTTP error ${response.status}`);
  }

  return response.json();
}

// Health check
export async function getHealth(): Promise<{ status: string; service: string }> {
  return apiFetch("/api/health");
}

// Users API
export async function getUsers(role?: string): Promise<User[]> {
  const params = role ? `?role=${role}` : "";
  return apiFetch(`/api/users${params}`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return apiFetch("/api/users", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getUser(userId: string): Promise<User> {
  return apiFetch(`/api/users/${userId}`);
}

export async function updateUser(
  userId: string,
  data: UserUpdate
): Promise<User> {
  return apiFetch(`/api/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return apiFetch(`/api/users/${userId}`, { method: "DELETE" });
}

// Teachers API
export async function getTeachers(): Promise<User[]> {
  return apiFetch("/api/teachers");
}

// Students API
export interface StudentFilters {
  status?: string;
  grade?: string;
  search?: string;
  class_id?: string;
}

export async function getStudents(filters?: StudentFilters): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.grade) params.append("grade", filters.grade);
  if (filters?.search) params.append("search", filters.search);
  if (filters?.class_id) params.append("class_id", filters.class_id);
  const queryString = params.toString();
  return apiFetch(`/api/students${queryString ? `?${queryString}` : ""}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return apiFetch("/api/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getStudent(studentId: string): Promise<StudentWithClasses> {
  return apiFetch(`/api/students/${studentId}`);
}

export async function updateStudent(
  studentId: string,
  data: StudentUpdate
): Promise<Student> {
  return apiFetch(`/api/students/${studentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(studentId: string): Promise<void> {
  return apiFetch(`/api/students/${studentId}`, { method: "DELETE" });
}

export async function getStudentAttendance(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<AttendanceWithDetails[]> {
  const params = new URLSearchParams();
  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  const queryString = params.toString();
  return apiFetch(
    `/api/students/${studentId}/attendance${queryString ? `?${queryString}` : ""}`
  );
}

// Classes API
export interface ClassFilters {
  teacher_id?: string;
  is_active?: boolean;
  search?: string;
}

export async function getClasses(filters?: ClassFilters): Promise<Class[]> {
  const params = new URLSearchParams();
  if (filters?.teacher_id) params.append("teacher_id", filters.teacher_id);
  if (filters?.is_active !== undefined)
    params.append("is_active", String(filters.is_active));
  if (filters?.search) params.append("search", filters.search);
  const queryString = params.toString();
  return apiFetch(`/api/classes${queryString ? `?${queryString}` : ""}`);
}

export async function createClass(data: ClassCreate): Promise<Class> {
  return apiFetch("/api/classes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getClass(classId: string): Promise<ClassWithStudents> {
  return apiFetch(`/api/classes/${classId}`);
}

export async function updateClass(
  classId: string,
  data: ClassUpdate
): Promise<Class> {
  return apiFetch(`/api/classes/${classId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteClass(classId: string): Promise<void> {
  return apiFetch(`/api/classes/${classId}`, { method: "DELETE" });
}

export async function getClassStudents(
  classId: string
): Promise<StudentSummary[]> {
  return apiFetch(`/api/classes/${classId}/students`);
}

export async function enrollStudent(
  classId: string,
  data: EnrollmentCreate
): Promise<Enrollment> {
  return apiFetch(`/api/classes/${classId}/students`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<void> {
  return apiFetch(`/api/classes/${classId}/students/${studentId}`, {
    method: "DELETE",
  });
}

export async function getClassAttendance(
  classId: string,
  options?: { date?: string; startDate?: string; endDate?: string }
): Promise<AttendanceWithDetails[]> {
  const params = new URLSearchParams();
  if (options?.date) params.append("date", options.date);
  if (options?.startDate) params.append("start_date", options.startDate);
  if (options?.endDate) params.append("end_date", options.endDate);
  const queryString = params.toString();
  return apiFetch(
    `/api/classes/${classId}/attendance${queryString ? `?${queryString}` : ""}`
  );
}

// Attendance API
export interface AttendanceFilters {
  student_id?: string;
  class_id?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
}

export async function getAttendance(
  filters?: AttendanceFilters
): Promise<AttendanceWithDetails[]> {
  const params = new URLSearchParams();
  if (filters?.student_id) params.append("student_id", filters.student_id);
  if (filters?.class_id) params.append("class_id", filters.class_id);
  if (filters?.start_date) params.append("start_date", filters.start_date);
  if (filters?.end_date) params.append("end_date", filters.end_date);
  if (filters?.status) params.append("status", filters.status);
  const queryString = params.toString();
  return apiFetch(`/api/attendance${queryString ? `?${queryString}` : ""}`);
}

export async function createAttendance(
  data: AttendanceCreate
): Promise<Attendance> {
  return apiFetch("/api/attendance", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttendanceRecord(
  attendanceId: string
): Promise<AttendanceWithDetails> {
  return apiFetch(`/api/attendance/${attendanceId}`);
}

export async function updateAttendance(
  attendanceId: string,
  data: AttendanceUpdate
): Promise<Attendance> {
  return apiFetch(`/api/attendance/${attendanceId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function bulkAttendance(
  data: BulkAttendanceRequest
): Promise<BulkAttendanceResponse> {
  return apiFetch("/api/attendance/bulk", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttendanceSummary(
  filters?: AttendanceFilters
): Promise<AttendanceSummary> {
  const params = new URLSearchParams();
  if (filters?.student_id) params.append("student_id", filters.student_id);
  if (filters?.class_id) params.append("class_id", filters.class_id);
  if (filters?.start_date) params.append("start_date", filters.start_date);
  if (filters?.end_date) params.append("end_date", filters.end_date);
  const queryString = params.toString();
  return apiFetch(
    `/api/attendance/summary${queryString ? `?${queryString}` : ""}`
  );
}

// Reports API
export async function getDailyReport(date?: string): Promise<DailyReport> {
  const params = date ? `?report_date=${date}` : "";
  return apiFetch(`/api/reports/daily${params}`);
}

export async function getStudentReport(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<StudentAttendanceReport> {
  const params = new URLSearchParams();
  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  const queryString = params.toString();
  return apiFetch(
    `/api/reports/student/${studentId}${queryString ? `?${queryString}` : ""}`
  );
}

export async function getClassReport(
  classId: string,
  startDate?: string,
  endDate?: string
): Promise<ClassAttendanceReport> {
  const params = new URLSearchParams();
  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  const queryString = params.toString();
  return apiFetch(
    `/api/reports/class/${classId}${queryString ? `?${queryString}` : ""}`
  );
}

// Dashboard API
export async function getDashboard(): Promise<DashboardMetrics> {
  return apiFetch("/api/dashboard");
}
