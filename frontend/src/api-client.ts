import {
  Student,
  StudentCreate,
  StudentUpdate,
  Class,
  ClassCreate,
  ClassUpdate,
  EnrolledStudent,
  AttendanceRecord,
  AttendanceCreate,
  AttendanceUpdate,
  BulkAttendanceResponse,
  AttendanceSummary,
  DashboardStats,
  DailyReport,
  StudentReport,
  ClassReport,
  User,
  PaginatedResponse,
  StudentStatus,
  AttendanceStatus,
  UserRole,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(error.detail || `HTTP error ${response.status}`);
  }

  return response.json();
}

// ============ STUDENTS ============

export async function getStudents(params?: {
  status?: StudentStatus;
  grade?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Student>> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.grade) searchParams.set("grade", params.grade);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return request<PaginatedResponse<Student>>(`/api/students${query ? `?${query}` : ""}`);
}

export async function getStudent(id: string): Promise<Student> {
  return request<Student>(`/api/students/${id}`);
}

export async function createStudent(data: StudentCreate): Promise<Student> {
  return request<Student>("/api/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateStudent(id: string, data: StudentUpdate): Promise<Student> {
  return request<Student>(`/api/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(id: string): Promise<void> {
  await request(`/api/students/${id}`, { method: "DELETE" });
}

export async function getStudentAttendance(
  id: string,
  params?: {
    date_from?: string;
    date_to?: string;
    page?: number;
    page_size?: number;
  }
): Promise<PaginatedResponse<AttendanceRecord>> {
  const searchParams = new URLSearchParams();
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return request<PaginatedResponse<AttendanceRecord>>(
    `/api/students/${id}/attendance${query ? `?${query}` : ""}`
  );
}

// ============ CLASSES ============

export async function getClasses(params?: {
  teacher_id?: string;
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<Class>> {
  const searchParams = new URLSearchParams();
  if (params?.teacher_id) searchParams.set("teacher_id", params.teacher_id);
  if (params?.is_active !== undefined) searchParams.set("is_active", params.is_active.toString());
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return request<PaginatedResponse<Class>>(`/api/classes${query ? `?${query}` : ""}`);
}

export async function getClass(id: string): Promise<Class> {
  return request<Class>(`/api/classes/${id}`);
}

export async function createClass(data: ClassCreate): Promise<Class> {
  return request<Class>("/api/classes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateClass(id: string, data: ClassUpdate): Promise<Class> {
  return request<Class>(`/api/classes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteClass(id: string): Promise<void> {
  await request(`/api/classes/${id}`, { method: "DELETE" });
}

export async function getClassStudents(id: string): Promise<EnrolledStudent[]> {
  return request<EnrolledStudent[]>(`/api/classes/${id}/students`);
}

export async function enrollStudent(classId: string, studentId: string): Promise<void> {
  await request(`/api/classes/${classId}/students`, {
    method: "POST",
    body: JSON.stringify({ student_id: studentId, class_id: classId }),
  });
}

export async function removeStudentFromClass(classId: string, studentId: string): Promise<void> {
  await request(`/api/classes/${classId}/students/${studentId}`, {
    method: "DELETE",
  });
}

export async function getClassAttendance(
  id: string,
  params?: {
    date?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    page_size?: number;
  }
): Promise<PaginatedResponse<AttendanceRecord>> {
  const searchParams = new URLSearchParams();
  if (params?.date) searchParams.set("date", params.date);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return request<PaginatedResponse<AttendanceRecord>>(
    `/api/classes/${id}/attendance${query ? `?${query}` : ""}`
  );
}

// ============ ATTENDANCE ============

export async function getAttendance(params?: {
  class_id?: string;
  student_id?: string;
  date_from?: string;
  date_to?: string;
  status?: AttendanceStatus;
  page?: number;
  page_size?: number;
}): Promise<PaginatedResponse<AttendanceRecord>> {
  const searchParams = new URLSearchParams();
  if (params?.class_id) searchParams.set("class_id", params.class_id);
  if (params?.student_id) searchParams.set("student_id", params.student_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.page_size) searchParams.set("page_size", params.page_size.toString());

  const query = searchParams.toString();
  return request<PaginatedResponse<AttendanceRecord>>(`/api/attendance${query ? `?${query}` : ""}`);
}

export async function bulkCreateAttendance(data: AttendanceCreate): Promise<BulkAttendanceResponse> {
  return request<BulkAttendanceResponse>("/api/attendance/bulk", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAttendanceRecord(id: string): Promise<AttendanceRecord> {
  return request<AttendanceRecord>(`/api/attendance/${id}`);
}

export async function updateAttendance(id: string, data: AttendanceUpdate): Promise<AttendanceRecord> {
  return request<AttendanceRecord>(`/api/attendance/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function getAttendanceSummary(params?: {
  student_id?: string;
  class_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<AttendanceSummary> {
  const searchParams = new URLSearchParams();
  if (params?.student_id) searchParams.set("student_id", params.student_id);
  if (params?.class_id) searchParams.set("class_id", params.class_id);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);

  const query = searchParams.toString();
  return request<AttendanceSummary>(`/api/attendance/summary${query ? `?${query}` : ""}`);
}

// ============ REPORTS ============

export async function getDailyReport(date?: string): Promise<DailyReport> {
  const query = date ? `?date=${date}` : "";
  return request<DailyReport>(`/api/reports/daily${query}`);
}

export async function getStudentReport(
  id: string,
  params?: { date_from?: string; date_to?: string }
): Promise<StudentReport> {
  const searchParams = new URLSearchParams();
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);

  const query = searchParams.toString();
  return request<StudentReport>(`/api/reports/student/${id}${query ? `?${query}` : ""}`);
}

export async function getClassReport(
  id: string,
  params?: { date_from?: string; date_to?: string }
): Promise<ClassReport> {
  const searchParams = new URLSearchParams();
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);

  const query = searchParams.toString();
  return request<ClassReport>(`/api/reports/class/${id}${query ? `?${query}` : ""}`);
}

// ============ DASHBOARD ============

export async function getDashboardStats(): Promise<DashboardStats> {
  return request<DashboardStats>("/api/dashboard/stats");
}

// ============ USERS ============

export async function getUsers(role?: UserRole): Promise<User[]> {
  const query = role ? `?role=${role}` : "";
  return request<User[]>(`/api/users${query}`);
}

export async function getUser(id: string): Promise<User> {
  return request<User>(`/api/users/${id}`);
}

// ============ GRADES ============

export async function getGrades(): Promise<string[]> {
  return request<string[]>("/api/grades");
}
