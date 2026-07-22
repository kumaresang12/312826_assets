import {
  User,
  LoginRequest,
  LoginResponse,
  Student,
  StudentCreate,
  StudentUpdate,
  Teacher,
  TeacherCreate,
  TeacherUpdate,
  Class,
  ClassCreate,
  Subject,
  SubjectCreate,
  Attendance,
  AttendanceCreate,
  Timetable,
  Holiday,
  HolidayCreate,
  Leave,
  LeaveCreate,
  Notification,
  Settings,
  SettingsUpdate,
  StudentReport,
  ClassReport,
  PaginatedResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem('authToken');
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE}/api${endpoint}`;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(authToken && { Authorization: `Bearer ${authToken}` }),
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Auth API
export async function login(data: LoginRequest): Promise<LoginResponse> {
  const response = await request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  setAuthToken(response.token);
  return response;
}

export async function logout(): Promise<void> {
  await request('/auth/logout', { method: 'POST' });
  setAuthToken(null);
}

export async function getCurrentUser(): Promise<User> {
  return request<User>('/users/me');
}

// Students API
export async function getStudents(params?: {
  class_id?: string;
  section?: string;
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Student>> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.set('class_id', params.class_id);
  if (params?.section) searchParams.set('section', params.section);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  const query = searchParams.toString();
  return request<PaginatedResponse<Student>>(`/students${query ? `?${query}` : ''}`);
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
  return request<void>(`/students/${id}`, { method: 'DELETE' });
}

// Teachers API
export async function getTeachers(params?: {
  department?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Teacher>> {
  const searchParams = new URLSearchParams();
  if (params?.department) searchParams.set('department', params.department);
  if (params?.search) searchParams.set('search', params.search);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString());
  const query = searchParams.toString();
  return request<PaginatedResponse<Teacher>>(`/teachers${query ? `?${query}` : ''}`);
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
  return request<void>(`/teachers/${id}`, { method: 'DELETE' });
}

// Classes API
export async function getClasses(params?: { academic_year?: string }): Promise<Class[]> {
  const searchParams = new URLSearchParams();
  if (params?.academic_year) searchParams.set('academic_year', params.academic_year);
  const query = searchParams.toString();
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

export async function getClassStudents(classId: string, section?: string): Promise<Student[]> {
  const searchParams = new URLSearchParams();
  if (section) searchParams.set('section', section);
  const query = searchParams.toString();
  return request<Student[]>(`/classes/${classId}/students${query ? `?${query}` : ''}`);
}

// Subjects API
export async function getSubjects(params?: { class_id?: string }): Promise<Subject[]> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.set('class_id', params.class_id);
  const query = searchParams.toString();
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

// Attendance API
export async function getAttendance(params?: {
  class_id?: string;
  section?: string;
  subject_id?: string;
  date?: string;
}): Promise<Attendance[]> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.set('class_id', params.class_id);
  if (params?.section) searchParams.set('section', params.section);
  if (params?.subject_id) searchParams.set('subject_id', params.subject_id);
  if (params?.date) searchParams.set('date', params.date);
  const query = searchParams.toString();
  return request<Attendance[]>(`/attendance${query ? `?${query}` : ''}`);
}

export async function getAttendanceById(id: string): Promise<Attendance> {
  return request<Attendance>(`/attendance/${id}`);
}

export async function submitAttendance(data: AttendanceCreate): Promise<Attendance> {
  return request<Attendance>('/attendance', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAttendance(id: string, data: AttendanceCreate): Promise<Attendance> {
  return request<Attendance>(`/attendance/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getAttendanceHistory(params?: {
  student_id?: string;
  class_id?: string;
  subject_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<Attendance[]> {
  const searchParams = new URLSearchParams();
  if (params?.student_id) searchParams.set('student_id', params.student_id);
  if (params?.class_id) searchParams.set('class_id', params.class_id);
  if (params?.subject_id) searchParams.set('subject_id', params.subject_id);
  if (params?.date_from) searchParams.set('date_from', params.date_from);
  if (params?.date_to) searchParams.set('date_to', params.date_to);
  const query = searchParams.toString();
  return request<Attendance[]>(`/attendance/history${query ? `?${query}` : ''}`);
}

// Timetables API
export async function getTimetables(params?: {
  class_id?: string;
  section?: string;
}): Promise<Timetable[]> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.set('class_id', params.class_id);
  if (params?.section) searchParams.set('section', params.section);
  const query = searchParams.toString();
  return request<Timetable[]>(`/timetables${query ? `?${query}` : ''}`);
}

export async function getTeacherTimetables(teacherId: string): Promise<Timetable[]> {
  return request<Timetable[]>(`/timetables/teacher/${teacherId}`);
}

// Holidays API
export async function getHolidays(params?: {
  type?: string;
  start_date?: string;
  end_date?: string;
}): Promise<Holiday[]> {
  const searchParams = new URLSearchParams();
  if (params?.type) searchParams.set('type', params.type);
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);
  const query = searchParams.toString();
  return request<Holiday[]>(`/holidays${query ? `?${query}` : ''}`);
}

export async function createHoliday(data: HolidayCreate): Promise<Holiday> {
  return request<Holiday>('/holidays', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteHoliday(id: string): Promise<void> {
  return request<void>(`/holidays/${id}`, { method: 'DELETE' });
}

// Leaves API
export async function getLeaves(params?: {
  student_id?: string;
  status?: string;
}): Promise<Leave[]> {
  const searchParams = new URLSearchParams();
  if (params?.student_id) searchParams.set('student_id', params.student_id);
  if (params?.status) searchParams.set('status', params.status);
  const query = searchParams.toString();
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

export async function approveLeave(id: string, remarks?: string): Promise<Leave> {
  const searchParams = new URLSearchParams();
  if (remarks) searchParams.set('remarks', remarks);
  const query = searchParams.toString();
  return request<Leave>(`/leaves/${id}/approve${query ? `?${query}` : ''}`, {
    method: 'PUT',
  });
}

export async function rejectLeave(id: string, remarks?: string): Promise<Leave> {
  const searchParams = new URLSearchParams();
  if (remarks) searchParams.set('remarks', remarks);
  const query = searchParams.toString();
  return request<Leave>(`/leaves/${id}/reject${query ? `?${query}` : ''}`, {
    method: 'PUT',
  });
}

// Notifications API
export async function getNotifications(): Promise<Notification[]> {
  return request<Notification[]>('/notifications');
}

export async function markNotificationRead(id: string): Promise<Notification> {
  return request<Notification>(`/notifications/${id}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead(): Promise<void> {
  return request<void>('/notifications/read-all', { method: 'PUT' });
}

// Reports API
export async function getStudentReport(
  studentId: string,
  params?: { start_date?: string; end_date?: string }
): Promise<StudentReport> {
  const searchParams = new URLSearchParams();
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);
  const query = searchParams.toString();
  return request<StudentReport>(`/reports/student/${studentId}${query ? `?${query}` : ''}`);
}

export async function getClassReport(
  classId: string,
  params?: { section?: string; start_date?: string; end_date?: string }
): Promise<ClassReport> {
  const searchParams = new URLSearchParams();
  if (params?.section) searchParams.set('section', params.section);
  if (params?.start_date) searchParams.set('start_date', params.start_date);
  if (params?.end_date) searchParams.set('end_date', params.end_date);
  const query = searchParams.toString();
  return request<ClassReport>(`/reports/class/${classId}${query ? `?${query}` : ''}`);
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

// Profile API
export async function updateProfile(data: { name?: string }): Promise<User> {
  return request<User>('/users/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Class update
export async function updateClass(id: string, data: { name?: string; sections?: string[]; class_teacher_id?: string }): Promise<Class> {
  return request<Class>(`/classes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteClass(id: string): Promise<void> {
  return request<void>(`/classes/${id}`, { method: 'DELETE' });
}

// Subject update
export async function updateSubject(id: string, data: { name?: string; assigned_classes?: string[]; weekly_periods?: number }): Promise<Subject> {
  return request<Subject>(`/subjects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteSubject(id: string): Promise<void> {
  return request<void>(`/subjects/${id}`, { method: 'DELETE' });
}

// Holiday update
export async function getHoliday(id: string): Promise<Holiday> {
  return request<Holiday>(`/holidays/${id}`);
}

export async function updateHoliday(id: string, data: { name?: string; type?: string; start_date?: string; end_date?: string }): Promise<Holiday> {
  return request<Holiday>(`/holidays/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// Leave create  
export async function createLeave(data: LeaveCreate): Promise<Leave> {
  return request<Leave>('/leaves', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
