/**
 * API client for SRAMS backend
 */
import type {
  Attendance,
  AttendanceCreate,
  AttendanceFilters,
  AttendanceUpdate,
  Class,
  ClassCreate,
  ClassReport,
  ClassUpdate,
  DailyReport,
  Leave,
  LeaveCreate,
  LeaveFilters,
  LeaveUpdate,
  Section,
  SectionCreate,
  SectionUpdate,
  Student,
  StudentCreate,
  StudentFilters,
  StudentReport,
  StudentUpdate,
  Subject,
  SubjectCreate,
  SubjectUpdate,
  Teacher,
  TeacherCreate,
  TeacherFilters,
  TeacherUpdate,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  params?: Record<string, string | undefined>;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, params } = options;

  let url = `${BASE}/api${endpoint}`;
  if (params) {
    const filteredParams: Record<string, string> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        filteredParams[key] = value;
      }
    });
    if (Object.keys(filteredParams).length > 0) {
      const searchParams = new URLSearchParams(filteredParams);
      url += `?${searchParams.toString()}`;
    }
  }

  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// === Students API ===
export const studentsApi = {
  list: (filters?: StudentFilters) =>
    request<Student[]>('/students', { params: filters as Record<string, string | undefined> }),
  get: (id: string) =>
    request<Student>(`/students/${id}`),
  create: (data: StudentCreate) =>
    request<Student>('/students', { method: 'POST', body: data }),
  update: (id: string, data: StudentUpdate) =>
    request<Student>(`/students/${id}`, { method: 'PUT', body: data }),
  delete: (id: string) =>
    request<void>(`/students/${id}`, { method: 'DELETE' }),
};

// === Teachers API ===
export const teachersApi = {
  list: (filters?: TeacherFilters) =>
    request<Teacher[]>('/teachers', { params: filters as Record<string, string | undefined> }),
  get: (id: string) =>
    request<Teacher>(`/teachers/${id}`),
  create: (data: TeacherCreate) =>
    request<Teacher>('/teachers', { method: 'POST', body: data }),
  update: (id: string, data: TeacherUpdate) =>
    request<Teacher>(`/teachers/${id}`, { method: 'PUT', body: data }),
  delete: (id: string) =>
    request<void>(`/teachers/${id}`, { method: 'DELETE' }),
};

// === Classes API ===
export const classesApi = {
  list: () => request<Class[]>('/classes'),
  get: (id: string) => request<Class>(`/classes/${id}`),
  create: (data: ClassCreate) =>
    request<Class>('/classes', { method: 'POST', body: data }),
  update: (id: string, data: ClassUpdate) =>
    request<Class>(`/classes/${id}`, { method: 'PUT', body: data }),
  delete: (id: string) =>
    request<void>(`/classes/${id}`, { method: 'DELETE' }),
};

// === Sections API ===
export const sectionsApi = {
  list: (classId?: string) =>
    request<Section[]>('/sections', { params: { class_id: classId } }),
  get: (id: string) => request<Section>(`/sections/${id}`),
  create: (data: SectionCreate) =>
    request<Section>('/sections', { method: 'POST', body: data }),
  update: (id: string, data: SectionUpdate) =>
    request<Section>(`/sections/${id}`, { method: 'PUT', body: data }),
  delete: (id: string) =>
    request<void>(`/sections/${id}`, { method: 'DELETE' }),
};

// === Subjects API ===
export const subjectsApi = {
  list: () => request<Subject[]>('/subjects'),
  get: (id: string) => request<Subject>(`/subjects/${id}`),
  create: (data: SubjectCreate) =>
    request<Subject>('/subjects', { method: 'POST', body: data }),
  update: (id: string, data: SubjectUpdate) =>
    request<Subject>(`/subjects/${id}`, { method: 'PUT', body: data }),
  delete: (id: string) =>
    request<void>(`/subjects/${id}`, { method: 'DELETE' }),
};

// === Attendance API ===
export const attendanceApi = {
  list: (filters?: AttendanceFilters) =>
    request<Attendance[]>('/attendance', { params: filters as Record<string, string | undefined> }),
  get: (id: string) => request<Attendance>(`/attendance/${id}`),
  create: (data: AttendanceCreate) =>
    request<Attendance>('/attendance', { method: 'POST', body: data }),
  createBulk: (records: AttendanceCreate[]) =>
    request<Attendance[]>('/attendance/bulk', { method: 'POST', body: { records } }),
  update: (id: string, data: AttendanceUpdate) =>
    request<Attendance>(`/attendance/${id}`, { method: 'PUT', body: data }),
};

// === Leaves API ===
export const leavesApi = {
  list: (filters?: LeaveFilters) =>
    request<Leave[]>('/leaves', { params: filters as Record<string, string | undefined> }),
  get: (id: string) => request<Leave>(`/leaves/${id}`),
  create: (data: LeaveCreate) =>
    request<Leave>('/leaves', { method: 'POST', body: data }),
  update: (id: string, data: LeaveUpdate) =>
    request<Leave>(`/leaves/${id}`, { method: 'PUT', body: data }),
};

// === Reports API ===
export const reportsApi = {
  daily: (date: string) =>
    request<DailyReport>('/reports/daily', { params: { report_date: date } }),
  student: (studentId: string, dateFrom?: string, dateTo?: string) =>
    request<StudentReport>(`/reports/student/${studentId}`, {
      params: { date_from: dateFrom, date_to: dateTo },
    }),
  class: (classId: string, dateFrom?: string, dateTo?: string) =>
    request<ClassReport>(`/reports/class/${classId}`, {
      params: { date_from: dateFrom, date_to: dateTo },
    }),
};
