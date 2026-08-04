/**
 * API client for STU Student Attendance System
 */

import type {
  AttendanceHistoryResponse,
  AttendanceRecordDetail,
  AttendanceSubmitResponse,
  ClassroomDetail,
  ClassroomWithStatus,
  CreateAttendanceRequest,
  LoginRequest,
  LoginResponse,
  SessionResponse,
  StudentListItem,
  SuccessResponse,
  Teacher,
} from './types';

// Base URL from Vite env - remove trailing slash
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Session token storage
const TOKEN_KEY = 'stu_auth_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// Helper function for authenticated requests
async function fetchWithAuth<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearToken();
    window.location.href = `${BASE}/login`;
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `HTTP error ${response.status}`);
  }

  return response.json();
}

// Authentication
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Login failed');
  }

  const data: LoginResponse = await response.json();
  if (data.success && data.token) {
    setToken(data.token);
  }
  return data;
}

export async function logout(): Promise<SuccessResponse> {
  try {
    const result = await fetchWithAuth<SuccessResponse>('/api/v1/auth/logout', {
      method: 'POST',
    });
    clearToken();
    return result;
  } catch {
    clearToken();
    return { success: true };
  }
}

export async function getSession(): Promise<SessionResponse> {
  return fetchWithAuth<SessionResponse>('/api/v1/auth/session');
}

// Teachers
export async function getCurrentTeacher(): Promise<Teacher> {
  return fetchWithAuth<Teacher>('/api/v1/teachers/me');
}

export async function getMyClassrooms(): Promise<ClassroomWithStatus[]> {
  return fetchWithAuth<ClassroomWithStatus[]>('/api/v1/teachers/me/classrooms');
}

// Classrooms
export async function getClassroom(classroomId: string): Promise<ClassroomDetail> {
  return fetchWithAuth<ClassroomDetail>(`/api/v1/classrooms/${classroomId}`);
}

export async function getClassroomStudents(classroomId: string): Promise<StudentListItem[]> {
  return fetchWithAuth<StudentListItem[]>(`/api/v1/classrooms/${classroomId}/students`);
}

// Attendance
export async function getAttendance(
  classroomId: string,
  date?: string
): Promise<AttendanceRecordDetail> {
  const query = date ? `?date=${date}` : '';
  return fetchWithAuth<AttendanceRecordDetail>(
    `/api/v1/classrooms/${classroomId}/attendance${query}`
  );
}

export async function submitAttendance(
  classroomId: string,
  data: CreateAttendanceRequest
): Promise<AttendanceSubmitResponse> {
  return fetchWithAuth<AttendanceSubmitResponse>(
    `/api/v1/classrooms/${classroomId}/attendance`,
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  );
}

export async function updateAttendance(
  classroomId: string,
  attendanceId: string,
  data: CreateAttendanceRequest
): Promise<AttendanceSubmitResponse> {
  return fetchWithAuth<AttendanceSubmitResponse>(
    `/api/v1/classrooms/${classroomId}/attendance/${attendanceId}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
    }
  );
}

export async function getAttendanceHistory(
  classroomId: string,
  startDate?: string,
  endDate?: string
): Promise<AttendanceHistoryResponse> {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  return fetchWithAuth<AttendanceHistoryResponse>(
    `/api/v1/classrooms/${classroomId}/attendance/history${query}`
  );
}
