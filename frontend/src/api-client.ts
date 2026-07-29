/**
 * API client for the Student Attendance Tracking Application
 */

import type {
  ApiResponse,
  AttendanceCreate,
  AttendanceUpdate,
  Class,
  ClassAttendanceResponse,
  ClassComparisonData,
  ClassCreate,
  ClassStudentAssignment,
  ClassTeacherAssignment,
  ClassUpdate,
  LoginCredentials,
  LoginResponse,
  LowAttendanceStudent,
  PaginatedRecords,
  Student,
  StudentCreate,
  StudentUpdate,
  SummaryStats,
  TrendDataPoint,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Get auth token from localStorage
const getToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

// Helper for authenticated requests
const authHeaders = (): HeadersInit => {
  const token = getToken();
  return token
    ? {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      }
    : {
        "Content-Type": "application/json",
      };
};

// Auth endpoints
export async function login(
  credentials: LoginCredentials
): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  return response.json();
}

export async function logout(): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: authHeaders(),
  });
  return response.json();
}

export async function getMe(): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/me`, {
    headers: authHeaders(),
  });
  return response.json();
}

// Attendance endpoints (Teacher)
export async function getMyClasses(): Promise<ApiResponse<Class[]>> {
  const response = await fetch(`${BASE}/api/attendance/classes`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getClassStudents(
  classId: string
): Promise<ApiResponse<Student[]>> {
  const response = await fetch(`${BASE}/api/attendance/students/${classId}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getClassAttendance(
  classId: string,
  date: string
): Promise<ClassAttendanceResponse> {
  const response = await fetch(`${BASE}/api/attendance/${classId}/${date}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function submitAttendance(
  data: AttendanceCreate
): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/attendance`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function updateAttendance(
  classId: string,
  date: string,
  data: AttendanceUpdate
): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/attendance/${classId}/${date}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

// Analytics endpoints (Admin)
export async function getAnalyticsSummary(): Promise<SummaryStats> {
  const response = await fetch(`${BASE}/api/analytics/summary`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getAnalyticsTrends(
  startDate: string,
  endDate: string,
  classIds?: string[]
): Promise<ApiResponse<TrendDataPoint[]>> {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });
  if (classIds && classIds.length > 0) {
    params.append("class_ids", classIds.join(","));
  }
  const response = await fetch(`${BASE}/api/analytics/trends?${params}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getAnalyticsByClass(
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<ClassComparisonData[]>> {
  const params = new URLSearchParams();
  if (startDate) params.append("start_date", startDate);
  if (endDate) params.append("end_date", endDate);
  const url = params.toString()
    ? `${BASE}/api/analytics/by-class?${params}`
    : `${BASE}/api/analytics/by-class`;
  const response = await fetch(url, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getLowAttendanceStudents(
  threshold?: number
): Promise<ApiResponse<LowAttendanceStudent[]>> {
  const params = threshold ? `?threshold=${threshold}` : "";
  const response = await fetch(`${BASE}/api/analytics/low-attendance${params}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function getDetailedRecords(
  page: number = 1,
  pageSize: number = 25,
  filters?: {
    startDate?: string;
    endDate?: string;
    classIds?: string[];
    studentSearch?: string;
  }
): Promise<PaginatedRecords> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (filters?.startDate) params.append("start_date", filters.startDate);
  if (filters?.endDate) params.append("end_date", filters.endDate);
  if (filters?.classIds && filters.classIds.length > 0) {
    params.append("class_ids", filters.classIds.join(","));
  }
  if (filters?.studentSearch) {
    params.append("student_search", filters.studentSearch);
  }
  const response = await fetch(`${BASE}/api/analytics/records?${params}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function exportCsv(filters?: {
  startDate?: string;
  endDate?: string;
  classIds?: string[];
}): Promise<Blob> {
  const params = new URLSearchParams();
  if (filters?.startDate) params.append("start_date", filters.startDate);
  if (filters?.endDate) params.append("end_date", filters.endDate);
  if (filters?.classIds && filters.classIds.length > 0) {
    params.append("class_ids", filters.classIds.join(","));
  }
  const url = params.toString()
    ? `${BASE}/api/analytics/export/csv?${params}`
    : `${BASE}/api/analytics/export/csv`;
  const response = await fetch(url, {
    headers: authHeaders(),
  });
  return response.blob();
}

// Student management endpoints (Admin)
export async function getStudents(
  search?: string,
  activeOnly: boolean = true
): Promise<ApiResponse<Student[]>> {
  const params = new URLSearchParams({ active_only: activeOnly.toString() });
  if (search) params.append("search", search);
  const response = await fetch(`${BASE}/api/students?${params}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function createStudent(
  data: StudentCreate
): Promise<ApiResponse<Student>> {
  const response = await fetch(`${BASE}/api/students`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function updateStudent(
  studentId: string,
  data: StudentUpdate
): Promise<ApiResponse<Student>> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function deleteStudent(studentId: string): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return response.json();
}

// Class management endpoints (Admin)
export async function getClasses(
  activeOnly: boolean = true
): Promise<ApiResponse<Class[]>> {
  const params = new URLSearchParams({ active_only: activeOnly.toString() });
  const response = await fetch(`${BASE}/api/classes?${params}`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function createClass(
  data: ClassCreate
): Promise<ApiResponse<Class>> {
  const response = await fetch(`${BASE}/api/classes`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function updateClass(
  classId: string,
  data: ClassUpdate
): Promise<ApiResponse<Class>> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function deleteClass(classId: string): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  return response.json();
}

export async function getClassStudentsList(
  classId: string
): Promise<ApiResponse<Student[]>> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    headers: authHeaders(),
  });
  return response.json();
}

export async function assignStudentsToClass(
  classId: string,
  data: ClassStudentAssignment
): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<ApiResponse> {
  const response = await fetch(
    `${BASE}/api/classes/${classId}/students/${studentId}`,
    {
      method: "DELETE",
      headers: authHeaders(),
    }
  );
  return response.json();
}

export async function assignTeacherToClass(
  classId: string,
  data: ClassTeacherAssignment
): Promise<ApiResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}/teachers`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  return response.json();
}
