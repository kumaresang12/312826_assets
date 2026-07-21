import {
  User,
  UserCreate,
  UserUpdate,
  Student,
  StudentCreate,
  StudentUpdate,
  Teacher,
  TeacherCreate,
  ClassWithTeacher,
  ClassCreate,
  ClassUpdate,
  ClassInfo,
  Attendance,
  AttendanceCreate,
  AttendanceUpdate,
  BulkAttendanceCreate,
  BulkAttendanceResponse,
  AttendanceSummary,
  StudentAttendanceReport,
  ClassAttendanceReport,
  DailyReport,
  AtRiskReport,
  Enrollment,
  EnrollmentCreate,
  AttendanceWithStudent,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }
  return response.json();
}

// ============ Health ============

export async function checkHealth(): Promise<{ status: string; service: string }> {
  const response = await fetch(`${BASE}/api/health`);
  return handleResponse(response);
}

// ============ Users ============

export async function getUsers(role?: string): Promise<User[]> {
  const params = new URLSearchParams();
  if (role) params.append('role', role);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/users${query}`);
  return handleResponse(response);
}

export async function createUser(data: UserCreate): Promise<User> {
  const response = await fetch(`${BASE}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getUser(userId: string): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`);
  return handleResponse(response);
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function deleteUser(userId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/users/${userId}`, { method: 'DELETE' });
  return handleResponse(response);
}

// ============ Students ============

export async function getStudents(filters?: {
  status?: string;
  grade?: string;
  search?: string;
}): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.grade) params.append('grade', filters.grade);
  if (filters?.search) params.append('search', filters.search);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/students${query}`);
  return handleResponse(response);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  const response = await fetch(`${BASE}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getStudent(studentId: string): Promise<Student> {
  const response = await fetch(`${BASE}/api/students/${studentId}`);
  return handleResponse(response);
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function deleteStudent(studentId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, { method: 'DELETE' });
  return handleResponse(response);
}

export async function getStudentAttendance(
  studentId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<Attendance[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/students/${studentId}/attendance${query}`);
  return handleResponse(response);
}

// ============ Teachers ============

export async function getTeachers(): Promise<Teacher[]> {
  const response = await fetch(`${BASE}/api/teachers`);
  return handleResponse(response);
}

export async function createTeacher(data: TeacherCreate): Promise<Teacher> {
  const response = await fetch(`${BASE}/api/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getTeacher(teacherId: string): Promise<Teacher> {
  const response = await fetch(`${BASE}/api/teachers/${teacherId}`);
  return handleResponse(response);
}

// ============ Classes ============

export async function getClasses(filters?: {
  teacher_id?: string;
  is_active?: boolean;
}): Promise<ClassWithTeacher[]> {
  const params = new URLSearchParams();
  if (filters?.teacher_id) params.append('teacher_id', filters.teacher_id);
  if (filters?.is_active !== undefined) params.append('is_active', String(filters.is_active));
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/classes${query}`);
  return handleResponse(response);
}

export async function createClass(data: ClassCreate): Promise<ClassInfo> {
  const response = await fetch(`${BASE}/api/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getClass(classId: string): Promise<ClassWithTeacher> {
  const response = await fetch(`${BASE}/api/classes/${classId}`);
  return handleResponse(response);
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<ClassInfo> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function deleteClass(classId: string): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, { method: 'DELETE' });
  return handleResponse(response);
}

export async function getClassStudents(classId: string): Promise<Student[]> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`);
  return handleResponse(response);
}

export async function enrollStudent(classId: string, data: EnrollmentCreate): Promise<Enrollment> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function removeStudentFromClass(
  classId: string,
  studentId: string
): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE}/api/classes/${classId}/students/${studentId}`, {
    method: 'DELETE',
  });
  return handleResponse(response);
}

export async function getClassAttendance(
  classId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<AttendanceWithStudent[]> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/classes/${classId}/attendance${query}`);
  return handleResponse(response);
}

// ============ Attendance ============

export async function getAttendance(filters?: {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: string;
}): Promise<Attendance[]> {
  const params = new URLSearchParams();
  if (filters?.class_id) params.append('class_id', filters.class_id);
  if (filters?.student_id) params.append('student_id', filters.student_id);
  if (filters?.date_from) params.append('date_from', filters.date_from);
  if (filters?.date_to) params.append('date_to', filters.date_to);
  if (filters?.status) params.append('status', filters.status);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/attendance${query}`);
  return handleResponse(response);
}

export async function createAttendance(data: AttendanceCreate): Promise<Attendance> {
  const response = await fetch(`${BASE}/api/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getAttendanceById(attendanceId: string): Promise<Attendance> {
  const response = await fetch(`${BASE}/api/attendance/${attendanceId}`);
  return handleResponse(response);
}

export async function updateAttendance(
  attendanceId: string,
  data: AttendanceUpdate
): Promise<Attendance> {
  const response = await fetch(`${BASE}/api/attendance/${attendanceId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function bulkCreateAttendance(
  data: BulkAttendanceCreate
): Promise<BulkAttendanceResponse> {
  const response = await fetch(`${BASE}/api/attendance/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse(response);
}

export async function getAttendanceSummary(filters?: {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<AttendanceSummary> {
  const params = new URLSearchParams();
  if (filters?.class_id) params.append('class_id', filters.class_id);
  if (filters?.student_id) params.append('student_id', filters.student_id);
  if (filters?.date_from) params.append('date_from', filters.date_from);
  if (filters?.date_to) params.append('date_to', filters.date_to);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/attendance/summary${query}`);
  return handleResponse(response);
}

// ============ Reports ============

export async function getDailyReport(reportDate?: string): Promise<DailyReport> {
  const params = new URLSearchParams();
  if (reportDate) params.append('report_date', reportDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/reports/daily${query}`);
  return handleResponse(response);
}

export async function getStudentReport(
  studentId: string,
  dateFrom?: string,
  dateTo?: string
): Promise<StudentAttendanceReport> {
  const params = new URLSearchParams();
  if (dateFrom) params.append('date_from', dateFrom);
  if (dateTo) params.append('date_to', dateTo);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/reports/student/${studentId}${query}`);
  return handleResponse(response);
}

export async function getClassReport(
  classId: string,
  reportDate?: string
): Promise<ClassAttendanceReport> {
  const params = new URLSearchParams();
  if (reportDate) params.append('report_date', reportDate);
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/reports/class/${classId}${query}`);
  return handleResponse(response);
}

export async function getAtRiskStudents(threshold?: number): Promise<AtRiskReport> {
  const params = new URLSearchParams();
  if (threshold !== undefined) params.append('threshold', String(threshold));
  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${BASE}/api/reports/at-risk${query}`);
  return handleResponse(response);
}
