/**
 * API client for Student Attendance Tracker
 */

import type {
  Student,
  StudentCreate,
  StudentUpdate,
  Attendance,
  AttendanceCreate,
  AttendanceBulkCreate,
  ApiResponse,
} from './types';

// Base URL derived from Vite config
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Generic fetch wrapper
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const url = `${BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  // Handle 204 No Content
  if (response.status === 204) {
    return {
      success: true,
      timestamp: new Date().toISOString(),
    };
  }

  const data = await response.json();
  return data;
}

// ============ Student API ============

export async function getStudents(): Promise<ApiResponse<Student[]>> {
  return apiFetch<Student[]>('/api/v1/students');
}

export async function getStudent(id: string): Promise<ApiResponse<Student>> {
  return apiFetch<Student>(`/api/v1/students/${id}`);
}

export async function createStudent(
  data: StudentCreate
): Promise<ApiResponse<Student>> {
  return apiFetch<Student>('/api/v1/students', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateStudent(
  id: string,
  data: StudentUpdate
): Promise<ApiResponse<Student>> {
  return apiFetch<Student>(`/api/v1/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(id: string): Promise<ApiResponse<void>> {
  return apiFetch<void>(`/api/v1/students/${id}`, {
    method: 'DELETE',
  });
}

// ============ Attendance API ============

export async function getAttendanceByDate(
  date: string
): Promise<ApiResponse<Attendance[]>> {
  return apiFetch<Attendance[]>(`/api/v1/attendance?date=${date}`);
}

export async function getStudentAttendance(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<ApiResponse<Attendance[]>> {
  let url = `/api/v1/attendance/student/${studentId}`;
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  if (params.toString()) url += `?${params.toString()}`;
  return apiFetch<Attendance[]>(url);
}

export async function createAttendance(
  data: AttendanceCreate
): Promise<ApiResponse<Attendance>> {
  return apiFetch<Attendance>('/api/v1/attendance', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function bulkUpdateAttendance(
  data: AttendanceBulkCreate
): Promise<ApiResponse<Attendance[]>> {
  return apiFetch<Attendance[]>('/api/v1/attendance/bulk', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
