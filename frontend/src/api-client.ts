import type {
  LoginRequest,
  LoginResponse,
  Class,
  Student,
  ClassAttendanceResponse,
  AttendanceSubmission,
  AttendanceRecordResponse,
  AbsenceReason,
  AttendanceStatistics,
  Notification,
  DailySubmissionStatus,
  AttendanceReportFilters,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = `${BASE}/login`;
    }
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
    throw new Error(error.detail || 'An error occurred');
  }
  return response.json();
}

// ============ Auth APIs ============
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<LoginResponse>(response);
}

export async function logout(): Promise<void> {
  await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// ============ Teacher APIs ============
export async function getTeacherClasses(): Promise<Class[]> {
  const response = await fetch(`${BASE}/api/teachers/classes`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Class[]>(response);
}

export async function getClassStudents(classId: string): Promise<Student[]> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Student[]>(response);
}

export async function getClassAttendance(classId: string, date: string): Promise<ClassAttendanceResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}/attendance/${date}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<ClassAttendanceResponse>(response);
}

export async function submitAttendance(data: AttendanceSubmission): Promise<AttendanceRecordResponse[]> {
  const response = await fetch(`${BASE}/api/attendance`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });
  return handleResponse<AttendanceRecordResponse[]>(response);
}

export async function updateAttendanceRecord(
  recordId: string,
  data: { status?: string; reason_code?: string | null; reason_notes?: string | null }
): Promise<AttendanceRecordResponse> {
  const response = await fetch(`${BASE}/api/attendance/${recordId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });
  return handleResponse<AttendanceRecordResponse>(response);
}

export async function getAbsenceReasons(): Promise<AbsenceReason[]> {
  const response = await fetch(`${BASE}/api/attendance/reasons`);
  return handleResponse<AbsenceReason[]>(response);
}

// ============ Admin APIs ============
export async function getAllClasses(): Promise<Class[]> {
  const response = await fetch(`${BASE}/api/classes`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Class[]>(response);
}

export async function getAllStudents(): Promise<Student[]> {
  const response = await fetch(`${BASE}/api/students`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Student[]>(response);
}

export async function getGradeLevels(): Promise<string[]> {
  const response = await fetch(`${BASE}/api/grade-levels`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<string[]>(response);
}

export async function getAttendanceReport(filters: AttendanceReportFilters): Promise<AttendanceRecordResponse[]> {
  const params = new URLSearchParams();
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);
  if (filters.class_id) params.append('class_id', filters.class_id);
  if (filters.grade_level) params.append('grade_level', filters.grade_level);
  if (filters.student_id) params.append('student_id', filters.student_id);
  if (filters.status) params.append('status', filters.status);

  const response = await fetch(`${BASE}/api/admin/reports/attendance?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<AttendanceRecordResponse[]>(response);
}

export async function exportAttendanceReport(filters: AttendanceReportFilters): Promise<Blob> {
  const params = new URLSearchParams();
  if (filters.start_date) params.append('start_date', filters.start_date);
  if (filters.end_date) params.append('end_date', filters.end_date);
  if (filters.class_id) params.append('class_id', filters.class_id);
  if (filters.grade_level) params.append('grade_level', filters.grade_level);
  if (filters.student_id) params.append('student_id', filters.student_id);
  if (filters.status) params.append('status', filters.status);

  const response = await fetch(`${BASE}/api/admin/reports/attendance/export?${params}`, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error('Failed to export report');
  }
  return response.blob();
}

export async function getAttendanceStatistics(startDate?: string, endDate?: string): Promise<AttendanceStatistics> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);

  const response = await fetch(`${BASE}/api/admin/reports/statistics?${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<AttendanceStatistics>(response);
}

export async function getNotificationLogs(): Promise<Notification[]> {
  const response = await fetch(`${BASE}/api/admin/notifications`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<Notification[]>(response);
}

export async function getDailySubmissionStatus(date?: string): Promise<DailySubmissionStatus> {
  const params = date ? `?target_date=${date}` : '';
  const response = await fetch(`${BASE}/api/admin/submissions/status${params}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse<DailySubmissionStatus>(response);
}
