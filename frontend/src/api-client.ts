import type {
  LoginCredentials,
  LoginResponse,
  AuthUser,
  Class,
  ClassCreate,
  Student,
  StudentCreate,
  StudentUpdate,
  Attendance,
  AttendanceBulkCreate,
  ClassAttendanceData,
  TeacherDashboard,
  AdminDashboard,
  TrendData,
  ReportSummary,
  Setting,
  User,
  UserCreate,
  UserUpdate,
  Pagination,
  StudentAttendanceHistory,
  AttendanceStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || error.message || 'Request failed');
  }
  return response.json();
}

// Auth endpoints
export async function login(credentials: LoginCredentials): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  return handleResponse<LoginResponse>(response);
}

export async function logout(): Promise<void> {
  await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
}

export async function getCurrentUser(): Promise<{ success: boolean; data: AuthUser }> {
  const response = await fetch(`${BASE}/api/auth/me`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function switchRole(newRole: 'teacher' | 'admin'): Promise<{ success: boolean; data: { current_role: string } }> {
  const response = await fetch(`${BASE}/api/auth/switch-role?new_role=${newRole}`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

// Dashboard endpoints
export async function getTeacherDashboard(): Promise<{ success: boolean; data: TeacherDashboard }> {
  const response = await fetch(`${BASE}/api/dashboard/teacher`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getAdminDashboard(): Promise<{ success: boolean; data: AdminDashboard }> {
  const response = await fetch(`${BASE}/api/dashboard/admin`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getAttendanceTrends(days: number = 7, classIds?: string[]): Promise<{ success: boolean; data: TrendData[] }> {
  const params = new URLSearchParams({ days: days.toString() });
  if (classIds?.length) {
    params.set('class_ids', classIds.join(','));
  }
  const response = await fetch(`${BASE}/api/dashboard/trends?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

// Class endpoints
export async function getClasses(): Promise<{ success: boolean; data: Class[] }> {
  const response = await fetch(`${BASE}/api/classes`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getClass(classId: string): Promise<{ success: boolean; data: Class }> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getClassStudents(classId: string): Promise<{ success: boolean; data: { class: Class; students: Student[]; count: number } }> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function createClass(data: ClassCreate): Promise<{ success: boolean; data: Class }> {
  const response = await fetch(`${BASE}/api/classes`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateClass(classId: string, data: Partial<ClassCreate>): Promise<{ success: boolean; data: Class }> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

// Student endpoints
export interface StudentFilters {
  search?: string;
  class_id?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}

export async function getStudents(filters?: StudentFilters): Promise<{ success: boolean; data: Student[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.class_id) params.set('class_id', filters.class_id);
  if (filters?.is_active !== undefined) params.set('is_active', filters.is_active.toString());
  if (filters?.page) params.set('page', filters.page.toString());
  if (filters?.page_size) params.set('page_size', filters.page_size.toString());
  
  const response = await fetch(`${BASE}/api/students?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getStudent(studentId: string): Promise<{ success: boolean; data: Student }> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function createStudent(data: StudentCreate): Promise<{ success: boolean; data: Student }> {
  const response = await fetch(`${BASE}/api/students`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<{ success: boolean; data: Student }> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function deleteStudent(studentId: string): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

// Attendance endpoints
export interface AttendanceFilters {
  start_date?: string;
  end_date?: string;
  class_ids?: string[];
  student_id?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}

export async function getAttendance(filters?: AttendanceFilters): Promise<{ success: boolean; data: Attendance[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  if (filters?.start_date) params.set('start_date', filters.start_date);
  if (filters?.end_date) params.set('end_date', filters.end_date);
  if (filters?.class_ids?.length) params.set('class_ids', filters.class_ids.join(','));
  if (filters?.student_id) params.set('student_id', filters.student_id);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.page) params.set('page', filters.page.toString());
  if (filters?.page_size) params.set('page_size', filters.page_size.toString());
  
  const response = await fetch(`${BASE}/api/attendance?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getClassAttendance(classId: string, date: string): Promise<{ success: boolean; data: ClassAttendanceData }> {
  const response = await fetch(`${BASE}/api/attendance/${classId}/${date}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function saveAttendance(data: AttendanceBulkCreate): Promise<{ success: boolean; message: string; data: { count: number } }> {
  const response = await fetch(`${BASE}/api/attendance`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateAttendance(attendanceId: string, data: { status?: AttendanceStatus; notes?: string }): Promise<{ success: boolean; data: Attendance }> {
  const response = await fetch(`${BASE}/api/attendance/${attendanceId}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getStudentAttendanceHistory(studentId: string, startDate?: string, endDate?: string): Promise<{ success: boolean; data: StudentAttendanceHistory }> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  
  const response = await fetch(`${BASE}/api/attendance/student/${studentId}?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

// Reports endpoints
export async function getReportAttendance(filters?: AttendanceFilters): Promise<{ success: boolean; data: Attendance[]; pagination: Pagination }> {
  const params = new URLSearchParams();
  if (filters?.start_date) params.set('start_date', filters.start_date);
  if (filters?.end_date) params.set('end_date', filters.end_date);
  if (filters?.class_ids?.length) params.set('class_ids', filters.class_ids.join(','));
  if (filters?.student_id) params.set('student_id', filters.student_id);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.page) params.set('page', filters.page.toString());
  if (filters?.page_size) params.set('page_size', filters.page_size.toString());
  
  const response = await fetch(`${BASE}/api/reports/attendance?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function getReportSummary(startDate?: string, endDate?: string, classIds?: string[]): Promise<{ success: boolean; data: ReportSummary }> {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  if (classIds?.length) params.set('class_ids', classIds.join(','));
  
  const response = await fetch(`${BASE}/api/reports/summary?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export function getExportUrl(filters?: AttendanceFilters): string {
  const params = new URLSearchParams();
  if (filters?.start_date) params.set('start_date', filters.start_date);
  if (filters?.end_date) params.set('end_date', filters.end_date);
  if (filters?.class_ids?.length) params.set('class_ids', filters.class_ids.join(','));
  if (filters?.student_id) params.set('student_id', filters.student_id);
  if (filters?.status) params.set('status', filters.status);
  
  return `${BASE}/api/reports/export?${params}`;
}

// Settings endpoints
export async function getSettings(): Promise<{ success: boolean; data: Setting[] }> {
  const response = await fetch(`${BASE}/api/settings`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function updateSetting(key: string, value: string, description?: string): Promise<{ success: boolean; data: Setting }> {
  const response = await fetch(`${BASE}/api/settings/${key}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ value, description }),
  });
  return handleResponse(response);
}

// User management endpoints
export async function getUsers(): Promise<{ success: boolean; data: User[] }> {
  const response = await fetch(`${BASE}/api/users`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(response);
}

export async function createUser(data: UserCreate): Promise<{ success: boolean; data: User }> {
  const response = await fetch(`${BASE}/api/users`, {
    method: 'POST',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<{ success: boolean; data: User }> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}
