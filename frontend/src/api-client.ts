import {
  LoginRequest,
  LoginResponse,
  User,
  Student,
  StudentCreate,
  StudentUpdate,
  StudentTransfer,
  Teacher,
  TeacherCreate,
  TeacherUpdate,
  Class,
  ClassCreate,
  ClassUpdate,
  Subject,
  SubjectCreate,
  SubjectUpdate,
  AttendanceRecord,
  AttendanceCreate,
  AttendanceUpdate,
  AttendanceAudit,
  Timetable,
  TimetableCreate,
  TimetableUpdate,
  TimetableSlot,
  Holiday,
  HolidayCreate,
  HolidayUpdate,
  Leave,
  LeaveCreate,
  LeaveApproval,
  Notification,
  Settings,
  SettingsUpdate,
  StudentReport,
  ClassReport,
  ConsecutiveAbsenceReport,
  TeacherSubmissionReport,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token) {
    localStorage.setItem('auth_token', token);
  } else {
    localStorage.removeItem('auth_token');
  }
}

export function getAuthToken(): string | null {
  if (!authToken) {
    authToken = localStorage.getItem('auth_token');
  }
  return authToken;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}/api${endpoint}`;
  const token = getAuthToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// Auth API
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await request('/auth/logout', { method: 'POST' });
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  return request('/auth/password-reset-request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, new_password: string): Promise<{ message: string }> {
  return request('/auth/password-reset', {
    method: 'POST',
    body: JSON.stringify({ token, new_password }),
  });
}

// Users API
export async function getCurrentUser(): Promise<User> {
  return request<User>('/users/me');
}

export async function updateCurrentUser(data: Partial<User>): Promise<User> {
  return request<User>('/users/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getUsers(): Promise<User[]> {
  return request<User[]>('/users');
}

// Students API
export async function getStudents(params?: {
  class_id?: string;
  section?: string;
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<Student[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Student[]>(`/students${query ? `?${query}` : ''}`);
}

export async function getStudent(id: string): Promise<Student> {
  return request<Student>(`/students/${id}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return request<Student>('/students', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateStudent(id: string, data: StudentUpdate): Promise<Student> {
  return request<Student>(`/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(id: string): Promise<void> {
  await request(`/students/${id}`, { method: 'DELETE' });
}

export async function bulkImportStudents(students: StudentCreate[]): Promise<{
  success_count: number;
  error_count: number;
  errors: Array<{ row: number; admission_number: string; error: string }>;
}> {
  return request('/students/bulk-import', {
    method: 'POST',
    body: JSON.stringify({ students }),
  });
}

export async function transferStudent(id: string, data: StudentTransfer): Promise<Student> {
  return request<Student>(`/students/${id}/transfer`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Teachers API
export async function getTeachers(params?: {
  department?: string;
  search?: string;
}): Promise<Teacher[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Teacher[]>(`/teachers${query ? `?${query}` : ''}`);
}

export async function getTeacher(id: string): Promise<Teacher> {
  return request<Teacher>(`/teachers/${id}`);
}

export async function createTeacher(data: TeacherCreate): Promise<Teacher> {
  return request<Teacher>('/teachers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTeacher(id: string, data: TeacherUpdate): Promise<Teacher> {
  return request<Teacher>(`/teachers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTeacher(id: string): Promise<void> {
  await request(`/teachers/${id}`, { method: 'DELETE' });
}

// Classes API
export async function getClasses(params?: { academic_year?: string }): Promise<Class[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Class[]>(`/classes${query ? `?${query}` : ''}`);
}

export async function getClass(id: string): Promise<Class> {
  return request<Class>(`/classes/${id}`);
}

export async function createClass(data: ClassCreate): Promise<Class> {
  return request<Class>('/classes', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateClass(id: string, data: ClassUpdate): Promise<Class> {
  return request<Class>(`/classes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteClass(id: string): Promise<void> {
  await request(`/classes/${id}`, { method: 'DELETE' });
}

export async function getClassStudents(classId: string, section?: string): Promise<Student[]> {
  const query = section ? `?section=${section}` : '';
  return request<Student[]>(`/classes/${classId}/students${query}`);
}

// Subjects API
export async function getSubjects(params?: { class_id?: string }): Promise<Subject[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Subject[]>(`/subjects${query ? `?${query}` : ''}`);
}

export async function getSubject(id: string): Promise<Subject> {
  return request<Subject>(`/subjects/${id}`);
}

export async function createSubject(data: SubjectCreate): Promise<Subject> {
  return request<Subject>('/subjects', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateSubject(id: string, data: SubjectUpdate): Promise<Subject> {
  return request<Subject>(`/subjects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSubject(id: string): Promise<void> {
  await request(`/subjects/${id}`, { method: 'DELETE' });
}

// Attendance API
export async function getAttendance(params?: {
  class_id?: string;
  section?: string;
  subject_id?: string;
  date?: string;
}): Promise<AttendanceRecord[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<AttendanceRecord[]>(`/attendance${query ? `?${query}` : ''}`);
}

export async function getAttendanceById(id: string): Promise<AttendanceRecord> {
  return request<AttendanceRecord>(`/attendance/${id}`);
}

export async function submitAttendance(data: AttendanceCreate): Promise<AttendanceRecord> {
  return request<AttendanceRecord>('/attendance', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAttendance(id: string, data: AttendanceUpdate): Promise<AttendanceRecord> {
  return request<AttendanceRecord>(`/attendance/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getAttendanceHistory(params?: {
  class_id?: string;
  section?: string;
  subject_id?: string;
  student_id?: string;
  start_date?: string;
  end_date?: string;
}): Promise<AttendanceRecord[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<AttendanceRecord[]>(`/attendance/history${query ? `?${query}` : ''}`);
}

export async function saveAttendanceDraft(data: AttendanceCreate): Promise<AttendanceRecord> {
  return request<AttendanceRecord>('/attendance/draft', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function saveDraft(data: AttendanceCreate): Promise<AttendanceRecord> {
  return saveAttendanceDraft(data);
}

export async function getAttendanceRecord(id: string): Promise<AttendanceRecord> {
  return getAttendanceById(id);
}

export async function getAttendanceAudit(params?: {
  attendance_id?: string;
  student_id?: string;
}): Promise<AttendanceAudit[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<AttendanceAudit[]>(`/attendance/audit${query ? `?${query}` : ''}`);
}

// Timetables API
export async function getTimetables(params?: {
  class_id?: string;
  section?: string;
}): Promise<Timetable[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Timetable[]>(`/timetables${query ? `?${query}` : ''}`);
}

export async function getTimetable(params?: {
  class_id?: string;
  section?: string;
}): Promise<Timetable[]> {
  return getTimetables(params);
}

export async function getTimetableById(id: string): Promise<Timetable> {
  return request<Timetable>(`/timetables/${id}`);
}

export async function createTimetable(data: TimetableCreate): Promise<Timetable> {
  return request<Timetable>('/timetables', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTimetable(id: string, data: TimetableUpdate): Promise<Timetable> {
  return request<Timetable>(`/timetables/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTimetable(id: string): Promise<void> {
  await request(`/timetables/${id}`, { method: 'DELETE' });
}

export async function getClassTimetables(classId: string, section?: string): Promise<Timetable[]> {
  const query = section ? `?section=${section}` : '';
  return request<Timetable[]>(`/timetables/class/${classId}${query}`);
}

export async function getTeacherTimetable(teacherId: string, day?: string): Promise<TimetableSlot[]> {
  const query = day ? `?day=${day}` : '';
  return request<TimetableSlot[]>(`/timetables/teacher/${teacherId}${query}`);
}

// Holidays API
export async function getHolidays(params?: { type?: string; year?: number }): Promise<Holiday[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Holiday[]>(`/holidays${query ? `?${query}` : ''}`);
}

export async function getHoliday(id: string): Promise<Holiday> {
  return request<Holiday>(`/holidays/${id}`);
}

export async function createHoliday(data: HolidayCreate): Promise<Holiday> {
  return request<Holiday>('/holidays', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateHoliday(id: string, data: HolidayUpdate): Promise<Holiday> {
  return request<Holiday>(`/holidays/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteHoliday(id: string): Promise<void> {
  await request(`/holidays/${id}`, { method: 'DELETE' });
}

// Leaves API
export async function getLeaves(params?: {
  student_id?: string;
  status?: string;
}): Promise<Leave[]> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<Leave[]>(`/leaves${query ? `?${query}` : ''}`);
}

export async function getLeave(id: string): Promise<Leave> {
  return request<Leave>(`/leaves/${id}`);
}

export async function applyLeave(data: LeaveCreate): Promise<Leave> {
  return request<Leave>('/leaves', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createLeave(data: LeaveCreate): Promise<Leave> {
  return applyLeave(data);
}

export async function approveLeave(id: string, data: LeaveApproval): Promise<Leave> {
  return request<Leave>(`/leaves/${id}/approve`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function rejectLeave(id: string, data: LeaveApproval): Promise<Leave> {
  return request<Leave>(`/leaves/${id}/reject`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Notifications API
export async function getNotifications(): Promise<Notification[]> {
  return request<Notification[]>('/notifications');
}

export async function markNotificationRead(id: string): Promise<Notification> {
  return request<Notification>(`/notifications/${id}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead(): Promise<{ message: string }> {
  return request('/notifications/read-all', { method: 'PUT' });
}

// Settings API
export async function getSettings(): Promise<Settings> {
  return request<Settings>('/settings');
}

export async function updateSettings(data: SettingsUpdate): Promise<Settings> {
  return request<Settings>('/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Reports API
export async function getStudentReport(
  studentId: string,
  params?: { start_date?: string; end_date?: string }
): Promise<StudentReport> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<StudentReport>(`/reports/student/${studentId}${query ? `?${query}` : ''}`);
}

export async function getClassReport(
  classId: string,
  params?: { section?: string; start_date?: string; end_date?: string }
): Promise<ClassReport> {
  const query = params ? new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString() : '';
  return request<ClassReport>(`/reports/class/${classId}${query ? `?${query}` : ''}`);
}

export async function getConsecutiveAbsenceReport(threshold?: number): Promise<ConsecutiveAbsenceReport[]> {
  const query = threshold ? `?threshold=${threshold}` : '';
  return request<ConsecutiveAbsenceReport[]>(`/reports/consecutive-absences${query}`);
}

export async function getTeacherSubmissionReport(): Promise<TeacherSubmissionReport[]> {
  return request<TeacherSubmissionReport[]>('/reports/teacher-submission');
}

// Health check
export async function healthCheck(): Promise<{ status: string }> {
  return request<{ status: string }>('/health');
}
