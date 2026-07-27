/**
 * API client for the Daily Attendance System
 */
import type {
  AnalyticsSummary,
  AttendanceRecord,
  AttendanceSubmission,
  AttendanceSubmissionResponse,
  AttendanceTrendPoint,
  CourseAttendanceReport,
  CourseListResponse,
  CurrentUser,
  DailyAttendanceReport,
  DepartmentComparison,
  DepartmentListResponse,
  DepartmentSummaryReport,
  HealthResponse,
  LowAttendanceStudent,
  SectionListResponse,
  StudentAttendanceReport,
  StudentListResponse,
  AttendanceStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper for API calls
async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(error.detail || `HTTP error ${response.status}`);
  }

  return response.json();
}

// Health check
export async function getHealth(): Promise<HealthResponse> {
  return fetchApi<HealthResponse>('/api/health');
}

// Auth / Users
export async function getCurrentUser(userId?: string): Promise<CurrentUser> {
  const params = userId ? `?user_id=${userId}` : '';
  return fetchApi<CurrentUser>(`/api/v1/auth/me${params}`);
}

export async function listUsers(): Promise<CurrentUser[]> {
  return fetchApi<CurrentUser[]>('/api/v1/users');
}

// Departments
export async function getDepartments(): Promise<DepartmentListResponse> {
  return fetchApi<DepartmentListResponse>('/api/v1/departments');
}

// Courses
export async function getCourses(params?: {
  user_id?: string;
  department_id?: string;
}): Promise<CourseListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.user_id) searchParams.set('user_id', params.user_id);
  if (params?.department_id) searchParams.set('department_id', params.department_id);
  const query = searchParams.toString();
  return fetchApi<CourseListResponse>(`/api/v1/courses${query ? `?${query}` : ''}`);
}

// Sections
export async function getSections(params?: {
  user_id?: string;
  course_id?: string;
}): Promise<SectionListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.user_id) searchParams.set('user_id', params.user_id);
  if (params?.course_id) searchParams.set('course_id', params.course_id);
  const query = searchParams.toString();
  return fetchApi<SectionListResponse>(`/api/v1/sections${query ? `?${query}` : ''}`);
}

// Students
export async function getStudentsBySection(
  courseId: string,
  sectionId: string
): Promise<StudentListResponse> {
  return fetchApi<StudentListResponse>(
    `/api/v1/courses/${courseId}/sections/${sectionId}/students`
  );
}

export async function getStudents(params?: {
  department_id?: string;
  search?: string;
}): Promise<StudentListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.department_id) searchParams.set('department_id', params.department_id);
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();
  return fetchApi<StudentListResponse>(`/api/v1/students${query ? `?${query}` : ''}`);
}

// Attendance
export async function getAttendance(
  sectionId: string,
  date: string
): Promise<AttendanceRecord[]> {
  return fetchApi<AttendanceRecord[]>(`/api/v1/attendance/${sectionId}/${date}`);
}

export async function submitAttendance(
  submission: AttendanceSubmission
): Promise<AttendanceSubmissionResponse> {
  return fetchApi<AttendanceSubmissionResponse>('/api/v1/attendance', {
    method: 'POST',
    body: JSON.stringify(submission),
  });
}

export async function updateAttendance(
  attendanceId: string,
  status: AttendanceStatus
): Promise<AttendanceRecord> {
  return fetchApi<AttendanceRecord>(
    `/api/v1/attendance/${attendanceId}?status=${status}`,
    { method: 'PUT' }
  );
}

export async function getAttendanceHistory(
  sectionId: string,
  params?: { from_date?: string; to_date?: string }
): Promise<AttendanceRecord[]> {
  const searchParams = new URLSearchParams();
  if (params?.from_date) searchParams.set('from_date', params.from_date);
  if (params?.to_date) searchParams.set('to_date', params.to_date);
  const query = searchParams.toString();
  return fetchApi<AttendanceRecord[]>(
    `/api/v1/attendance/history/${sectionId}${query ? `?${query}` : ''}`
  );
}

// Reports
export async function getDailyReport(params: {
  report_date: string;
  department_id?: string;
  course_id?: string;
}): Promise<DailyAttendanceReport[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('report_date', params.report_date);
  if (params.department_id) searchParams.set('department_id', params.department_id);
  if (params.course_id) searchParams.set('course_id', params.course_id);
  return fetchApi<DailyAttendanceReport[]>(`/api/v1/reports/daily?${searchParams}`);
}

export async function getStudentReport(
  studentId: string,
  threshold?: number
): Promise<StudentAttendanceReport> {
  const params = threshold ? `?threshold=${threshold}` : '';
  return fetchApi<StudentAttendanceReport>(`/api/v1/reports/student/${studentId}${params}`);
}

export async function getCourseReport(
  courseId: string,
  threshold?: number
): Promise<CourseAttendanceReport[]> {
  const params = threshold ? `?threshold=${threshold}` : '';
  return fetchApi<CourseAttendanceReport[]>(`/api/v1/reports/course/${courseId}${params}`);
}

export async function getDepartmentReport(
  departmentId: string,
  threshold?: number
): Promise<DepartmentSummaryReport> {
  const params = threshold ? `?threshold=${threshold}` : '';
  return fetchApi<DepartmentSummaryReport>(
    `/api/v1/reports/department/${departmentId}${params}`
  );
}

export async function getLowAttendanceReport(params?: {
  threshold?: number;
  department_id?: string;
  course_id?: string;
}): Promise<LowAttendanceStudent[]> {
  const searchParams = new URLSearchParams();
  if (params?.threshold) searchParams.set('threshold', params.threshold.toString());
  if (params?.department_id) searchParams.set('department_id', params.department_id);
  if (params?.course_id) searchParams.set('course_id', params.course_id);
  const query = searchParams.toString();
  return fetchApi<LowAttendanceStudent[]>(
    `/api/v1/reports/low-attendance${query ? `?${query}` : ''}`
  );
}

// Analytics
export async function getAttendanceTrend(params: {
  from_date: string;
  to_date: string;
  department_id?: string;
  course_id?: string;
  section_id?: string;
}): Promise<AttendanceTrendPoint[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('from_date', params.from_date);
  searchParams.set('to_date', params.to_date);
  if (params.department_id) searchParams.set('department_id', params.department_id);
  if (params.course_id) searchParams.set('course_id', params.course_id);
  if (params.section_id) searchParams.set('section_id', params.section_id);
  return fetchApi<AttendanceTrendPoint[]>(`/api/v1/analytics/trend?${searchParams}`);
}

export async function getDepartmentComparison(params?: {
  from_date?: string;
  to_date?: string;
}): Promise<DepartmentComparison[]> {
  const searchParams = new URLSearchParams();
  if (params?.from_date) searchParams.set('from_date', params.from_date);
  if (params?.to_date) searchParams.set('to_date', params.to_date);
  const query = searchParams.toString();
  return fetchApi<DepartmentComparison[]>(
    `/api/v1/analytics/comparison${query ? `?${query}` : ''}`
  );
}

export async function getAnalyticsSummary(params?: {
  from_date?: string;
  to_date?: string;
  department_id?: string;
  threshold?: number;
}): Promise<AnalyticsSummary> {
  const searchParams = new URLSearchParams();
  if (params?.from_date) searchParams.set('from_date', params.from_date);
  if (params?.to_date) searchParams.set('to_date', params.to_date);
  if (params?.department_id) searchParams.set('department_id', params.department_id);
  if (params?.threshold) searchParams.set('threshold', params.threshold.toString());
  const query = searchParams.toString();
  return fetchApi<AnalyticsSummary>(`/api/v1/analytics/summary${query ? `?${query}` : ''}`);
}
