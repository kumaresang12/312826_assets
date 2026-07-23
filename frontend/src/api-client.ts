import type {
  AuthResponse,
  User,
  UserLogin,
  Class,
  ClassCreate,
  ClassUpdate,
  ClassWithStudents,
  Student,
  StudentCreate,
  StudentUpdate,
  StudentWithClass,
  PaginatedResponse,
  MessageResponse,
  AttendanceSubmit,
  AttendanceSubmitResponse,
  DailyAttendance,
  StudentAttendanceHistory,
  ClassAttendanceReport,
  TeacherClassCreate,
  ExportResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// ============== Authentication ==============

export async function login(credentials: UserLogin): Promise<AuthResponse> {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  return response.json();
}

export async function logout(): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/auth/logout`, {
    method: 'POST',
  });
  return response.json();
}

// ============== Users ==============

export async function getUsers(): Promise<User[]> {
  const response = await fetch(`${BASE}/api/users`);
  return response.json();
}

export async function getTeachers(): Promise<User[]> {
  const response = await fetch(`${BASE}/api/users/teachers`);
  return response.json();
}

export async function getUser(userId: string): Promise<User> {
  const response = await fetch(`${BASE}/api/users/${userId}`);
  if (!response.ok) throw new Error('User not found');
  return response.json();
}

// ============== Classes ==============

export async function getClasses(isActive?: boolean): Promise<Class[]> {
  const params = new URLSearchParams();
  if (isActive !== undefined) params.append('is_active', String(isActive));
  const url = params.toString() ? `${BASE}/api/classes?${params}` : `${BASE}/api/classes`;
  const response = await fetch(url);
  return response.json();
}

export async function getClassDetails(classId: string): Promise<ClassWithStudents> {
  const response = await fetch(`${BASE}/api/classes/${classId}`);
  if (!response.ok) throw new Error('Class not found');
  return response.json();
}

export async function createClass(data: ClassCreate): Promise<Class> {
  const response = await fetch(`${BASE}/api/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function updateClass(classId: string, data: ClassUpdate): Promise<Class> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update class');
  return response.json();
}

export async function deleteClass(classId: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}`, {
    method: 'DELETE',
  });
  return response.json();
}

export async function assignTeacherToClass(classId: string, data: TeacherClassCreate): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}/teachers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return response.json();
}

export async function removeTeacherFromClass(classId: string, userId: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/classes/${classId}/teachers/${userId}`, {
    method: 'DELETE',
  });
  return response.json();
}

export async function getTeacherClasses(userId: string): Promise<Class[]> {
  const response = await fetch(`${BASE}/api/classes/teacher/${userId}`);
  return response.json();
}

// ============== Students ==============

export async function getStudents(params?: {
  class_id?: string;
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Student>> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.append('class_id', params.class_id);
  if (params?.search) searchParams.append('search', params.search);
  if (params?.is_active !== undefined) searchParams.append('is_active', String(params.is_active));
  if (params?.page) searchParams.append('page', String(params.page));
  if (params?.page_size) searchParams.append('page_size', String(params.page_size));
  
  const url = searchParams.toString() ? `${BASE}/api/students?${searchParams}` : `${BASE}/api/students`;
  const response = await fetch(url);
  return response.json();
}

export async function getStudentDetails(studentId: string): Promise<StudentWithClass> {
  const response = await fetch(`${BASE}/api/students/${studentId}`);
  if (!response.ok) throw new Error('Student not found');
  return response.json();
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  const response = await fetch(`${BASE}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to create student');
  }
  return response.json();
}

export async function updateStudent(studentId: string, data: StudentUpdate): Promise<Student> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update student');
  return response.json();
}

export async function deleteStudent(studentId: string): Promise<MessageResponse> {
  const response = await fetch(`${BASE}/api/students/${studentId}`, {
    method: 'DELETE',
  });
  return response.json();
}

// ============== Attendance ==============

export async function getDailyAttendance(classId: string, date: string): Promise<DailyAttendance> {
  const response = await fetch(`${BASE}/api/attendance/${classId}/${date}`);
  if (!response.ok) throw new Error('Failed to fetch attendance');
  return response.json();
}

export async function submitAttendance(data: AttendanceSubmit): Promise<AttendanceSubmitResponse> {
  const response = await fetch(`${BASE}/api/attendance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to submit attendance');
  }
  return response.json();
}

export async function getStudentAttendanceHistory(
  studentId: string,
  startDate?: string,
  endDate?: string
): Promise<StudentAttendanceHistory> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  
  const url = params.toString()
    ? `${BASE}/api/attendance/student/${studentId}?${params}`
    : `${BASE}/api/attendance/student/${studentId}`;
  
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch attendance history');
  return response.json();
}

export async function getClassAttendanceReport(
  classId: string,
  startDate: string,
  endDate: string
): Promise<ClassAttendanceReport> {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });
  
  const response = await fetch(`${BASE}/api/attendance/report/class/${classId}?${params}`);
  if (!response.ok) throw new Error('Failed to fetch class report');
  return response.json();
}

export async function exportAttendance(
  startDate: string,
  endDate: string,
  classId?: string
): Promise<ExportResponse> {
  const params = new URLSearchParams({
    start_date: startDate,
    end_date: endDate,
  });
  if (classId) params.append('class_id', classId);
  
  const response = await fetch(`${BASE}/api/attendance/export?${params}`);
  if (!response.ok) throw new Error('Failed to export attendance');
  return response.json();
}
