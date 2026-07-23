import {
  User,
  LoginRequest,
  LoginResponse,
  Student,
  StudentCreate,
  StudentUpdate,
  StudentTransferRequest,
  BulkPromoteRequest,
  Teacher,
  TeacherCreate,
  TeacherUpdate,
  Class,
  ClassCreate,
  ClassUpdate,
  Section,
  SectionCreate,
  SectionUpdate,
  Subject,
  SubjectCreate,
  SubjectUpdate,
  Attendance,
  AttendanceSubmit,
  AttendanceUpdate,
  AttendanceDraft,
  AttendanceAudit,
  TimetableEntry,
  TimetableEntryCreate,
  TimetableEntryUpdate,
  Leave,
  LeaveCreate,
  LeaveUpdate,
  LeaveRejectRequest,
  Holiday,
  HolidayCreate,
  HolidayUpdate,
  CalendarEvent,
  CalendarEventCreate,
  CalendarEventUpdate,
  Notification,
  NotificationBroadcast,
  SchoolSettings,
  AttendanceSettings,
  Settings,
  AdminDashboard,
  TeacherDashboard,
  StudentDashboard,
  ParentDashboard,
  TrendData,
  ComparisonData,
  StudentAttendanceReport,
  ClassAttendanceReport,
  SchoolReport,
  LowAttendanceStudent,
  ConsecutiveAbsenceStudent,
  PaginatedResponse,
  SearchResult,
  PendingAttendance,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
}

interface ApiError {
  detail: string;
  status: number;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(`${BASE}/api/v1${endpoint}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      });
    }
    return url.toString();
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, params } = options;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const token = this.getToken();
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(this.buildUrl(endpoint, params), {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (response.status === 401) {
      this.setToken(null);
      window.location.href = `${BASE}/login`;
      throw { detail: 'Session expired', status: 401 } as ApiError;
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw { detail: error.detail || 'Request failed', status: response.status } as ApiError;
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // Auth endpoints
  auth = {
    login: (data: LoginRequest) =>
      this.request<LoginResponse>('/auth/login', { method: 'POST', body: data }),
    logout: () => this.request('/auth/logout', { method: 'POST' }),
    me: () => this.request<User>('/auth/me'),
    resetPassword: (email: string) =>
      this.request('/auth/password/reset', { method: 'POST', body: { email } }),
    changePassword: (current_password: string, new_password: string) =>
      this.request('/auth/password/change', { method: 'POST', body: { current_password, new_password } }),
  };

  // Students endpoints
  students = {
    list: (params?: { page?: number; page_size?: number; class_id?: string; section_id?: string; status?: string; search?: string }) =>
      this.request<PaginatedResponse<Student>>('/students/', { params }),
    get: (id: string) => this.request<Student>(`/students/${id}`),
    create: (data: StudentCreate) => this.request<Student>('/students/', { method: 'POST', body: data }),
    update: (id: string, data: StudentUpdate) => this.request<Student>(`/students/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/students/${id}`, { method: 'DELETE' }),
    transfer: (id: string, data: StudentTransferRequest) => this.request<Student>(`/students/${id}/transfer`, { method: 'POST', body: data }),
    export: (params?: { format?: string; class_id?: string }) => this.request<Blob>('/students/export', { params }),
    promote: (data: BulkPromoteRequest) => this.request('/students/promote', { method: 'POST', body: data }),
    getAttendance: (id: string, params?: { start_date?: string; end_date?: string }) =>
      this.request<Attendance[]>(`/students/${id}/attendance`, { params }),
    getLeaves: (id: string) => this.request<Leave[]>(`/students/${id}/leaves`),
  };

  // Teachers endpoints
  teachers = {
    list: (params?: { page?: number; page_size?: number; status?: string; search?: string }) =>
      this.request<PaginatedResponse<Teacher>>('/teachers/', { params }),
    get: (id: string) => this.request<Teacher>(`/teachers/${id}`),
    create: (data: TeacherCreate) => this.request<Teacher>('/teachers/', { method: 'POST', body: data }),
    update: (id: string, data: TeacherUpdate) => this.request<Teacher>(`/teachers/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/teachers/${id}`, { method: 'DELETE' }),
    resetPassword: (id: string) => this.request(`/teachers/${id}/password/reset`, { method: 'POST' }),
    getClasses: (id: string) => this.request<Section[]>(`/teachers/${id}/classes`),
    getTimetable: (id: string) => this.request<TimetableEntry[]>(`/teachers/${id}/timetable`),
    getSubmissions: (id: string) => this.request<{ total: number; submitted: number; percentage: number }>(`/teachers/${id}/submissions`),
  };

  // Classes endpoints
  classes = {
    list: (params?: { status?: string }) => this.request<Class[]>('/classes/', { params }),
    get: (id: string) => this.request<Class>(`/classes/${id}`),
    create: (data: ClassCreate) => this.request<Class>('/classes/', { method: 'POST', body: data }),
    update: (id: string, data: ClassUpdate) => this.request<Class>(`/classes/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/classes/${id}`, { method: 'DELETE' }),
    getStudents: (id: string) => this.request<Student[]>(`/classes/${id}/students`),
    assignTeacher: (id: string, teacher_id: string) =>
      this.request(`/classes/${id}/teacher`, { method: 'POST', body: { teacher_id } }),
    assignSubjects: (id: string, subject_ids: string[]) =>
      this.request(`/classes/${id}/subjects`, { method: 'POST', body: { subject_ids } }),
  };

  // Sections endpoints
  sections = {
    list: (params?: { class_id?: string }) => this.request<Section[]>('/sections/', { params }),
    get: (id: string) => this.request<Section>(`/sections/${id}`),
    create: (data: SectionCreate) => this.request<Section>('/sections/', { method: 'POST', body: data }),
    update: (id: string, data: SectionUpdate) => this.request<Section>(`/sections/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/sections/${id}`, { method: 'DELETE' }),
  };

  // Subjects endpoints
  subjects = {
    list: () => this.request<Subject[]>('/subjects/'),
    get: (id: string) => this.request<Subject>(`/subjects/${id}`),
    create: (data: SubjectCreate) => this.request<Subject>('/subjects/', { method: 'POST', body: data }),
    update: (id: string, data: SubjectUpdate) => this.request<Subject>(`/subjects/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/subjects/${id}`, { method: 'DELETE' }),
    assignTeachers: (id: string, assignments: Array<{ teacher_id: string; class_id: string; section_id: string }>) =>
      this.request(`/subjects/${id}/teachers`, { method: 'POST', body: { assignments } }),
  };

  // Attendance endpoints
  attendance = {
    list: (params?: { class_id?: string; section_id?: string; date?: string; start_date?: string; end_date?: string }) =>
      this.request<Attendance[]>('/attendance/', { params }),
    submit: (data: AttendanceSubmit) => this.request<Attendance[]>('/attendance/', { method: 'POST', body: data }),
    update: (id: string, data: AttendanceUpdate) => this.request<Attendance>(`/attendance/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/attendance/${id}`, { method: 'DELETE' }),
    getByDate: (date: string, params?: { class_id?: string; section_id?: string }) =>
      this.request<Attendance[]>(`/attendance/date/${date}`, { params }),
    saveDraft: (data: AttendanceSubmit) => this.request('/attendance/draft', { method: 'POST', body: data }),
    getDraft: (params: { class_id: string; section_id: string; date: string; subject_id?: string }) =>
      this.request<AttendanceDraft | null>('/attendance/draft', { params }),
    lock: (id: string) => this.request(`/attendance/${id}/lock`, { method: 'POST' }),
    unlock: (id: string) => this.request(`/attendance/${id}/unlock`, { method: 'POST' }),
    getAudit: (params?: { attendance_id?: string; date?: string }) =>
      this.request<AttendanceAudit[]>('/attendance/audit', { params }),
    getPending: () => this.request<PendingAttendance[]>('/attendance/pending'),
  };

  // Timetable endpoints
  timetables = {
    list: () => this.request<TimetableEntry[]>('/timetables/'),
    get: (id: string) => this.request<TimetableEntry>(`/timetables/${id}`),
    create: (data: TimetableEntryCreate) => this.request<TimetableEntry>('/timetables/', { method: 'POST', body: data }),
    update: (id: string, data: TimetableEntryUpdate) => this.request<TimetableEntry>(`/timetables/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/timetables/${id}`, { method: 'DELETE' }),
    getByClass: (classId: string) => this.request<TimetableEntry[]>(`/timetables/class/${classId}`),
    getByTeacher: (teacherId: string) => this.request<TimetableEntry[]>(`/timetables/teacher/${teacherId}`),
    getToday: () => this.request<TimetableEntry[]>('/timetables/today'),
  };

  // Leaves endpoints
  leaves = {
    list: (params?: { status?: string; applicant_type?: string }) => this.request<Leave[]>('/leaves/', { params }),
    get: (id: string) => this.request<Leave>(`/leaves/${id}`),
    create: (data: LeaveCreate) => this.request<Leave>('/leaves/', { method: 'POST', body: data }),
    update: (id: string, data: LeaveUpdate) => this.request<Leave>(`/leaves/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/leaves/${id}`, { method: 'DELETE' }),
    approve: (id: string) => this.request<Leave>(`/leaves/${id}/approve`, { method: 'POST' }),
    reject: (id: string, data: LeaveRejectRequest) => this.request<Leave>(`/leaves/${id}/reject`, { method: 'POST', body: data }),
    getPending: () => this.request<Leave[]>('/leaves/pending'),
  };

  // Holidays endpoints
  holidays = {
    list: (params?: { year?: number }) => this.request<Holiday[]>('/holidays/', { params }),
    get: (id: string) => this.request<Holiday>(`/holidays/${id}`),
    create: (data: HolidayCreate) => this.request<Holiday>('/holidays/', { method: 'POST', body: data }),
    update: (id: string, data: HolidayUpdate) => this.request<Holiday>(`/holidays/${id}`, { method: 'PUT', body: data }),
    delete: (id: string) => this.request(`/holidays/${id}`, { method: 'DELETE' }),
    getCalendar: (params?: { year?: number; month?: number }) => this.request<Holiday[]>('/holidays/calendar', { params }),
  };

  // Calendar endpoints
  calendar = {
    listEvents: (params?: { start_date?: string; end_date?: string }) =>
      this.request<CalendarEvent[]>('/calendar/events', { params }),
    getEvent: (id: string) => this.request<CalendarEvent>(`/calendar/events/${id}`),
    createEvent: (data: CalendarEventCreate) => this.request<CalendarEvent>('/calendar/events', { method: 'POST', body: data }),
    updateEvent: (id: string, data: CalendarEventUpdate) => this.request<CalendarEvent>(`/calendar/events/${id}`, { method: 'PUT', body: data }),
    deleteEvent: (id: string) => this.request(`/calendar/events/${id}`, { method: 'DELETE' }),
    getMonth: (year: number, month: number) =>
      this.request<{ holidays: Holiday[]; events: CalendarEvent[]; working_days: string[] }>(`/calendar/month/${year}/${month}`),
  };

  // Reports endpoints
  reports = {
    student: (id: string, params?: { start_date?: string; end_date?: string }) =>
      this.request<StudentAttendanceReport>(`/reports/student/${id}`, { params }),
    class: (id: string, params?: { start_date?: string; end_date?: string; section_id?: string }) =>
      this.request<ClassAttendanceReport>(`/reports/class/${id}`, { params }),
    teacher: (id: string, params?: { start_date?: string; end_date?: string }) =>
      this.request<{ teacher: Teacher; submissions: number; total: number; percentage: number }>(`/reports/teacher/${id}`, { params }),
    school: (params?: { start_date?: string; end_date?: string }) =>
      this.request<SchoolReport>('/reports/school', { params }),
    consecutiveAbsence: (params?: { threshold?: number; class_id?: string }) =>
      this.request<ConsecutiveAbsenceStudent[]>('/reports/consecutive-absence', { params }),
    lowAttendance: (params?: { threshold?: number; class_id?: string }) =>
      this.request<LowAttendanceStudent[]>('/reports/low-attendance', { params }),
    export: (params: { type: string; format: string; id?: string }) =>
      this.request<Blob>('/reports/export', { params }),
  };

  // Notifications endpoints
  notifications = {
    list: (params?: { page?: number; is_read?: boolean }) => this.request<Notification[]>('/notifications/', { params }),
    get: (id: string) => this.request<Notification>(`/notifications/${id}`),
    markRead: (id: string) => this.request(`/notifications/${id}/read`, { method: 'PUT' }),
    delete: (id: string) => this.request(`/notifications/${id}`, { method: 'DELETE' }),
    getUnreadCount: () => this.request<{ count: number }>('/notifications/unread/count'),
    broadcast: (data: NotificationBroadcast) => this.request('/notifications/broadcast', { method: 'POST', body: data }),
  };

  // Settings endpoints
  settings = {
    getAll: () => this.request<Settings>('/settings/'),
    updateAll: (data: Partial<Settings>) => this.request<Settings>('/settings/', { method: 'PUT', body: data }),
    getSchool: () => this.request<SchoolSettings>('/settings/school'),
    updateSchool: (data: Partial<SchoolSettings>) => this.request<SchoolSettings>('/settings/school', { method: 'PUT', body: data }),
    getAttendance: () => this.request<AttendanceSettings>('/settings/attendance'),
    updateAttendance: (data: Partial<AttendanceSettings>) =>
      this.request<AttendanceSettings>('/settings/attendance', { method: 'PUT', body: data }),
  };

  // Dashboard endpoints
  dashboard = {
    admin: () => this.request<AdminDashboard>('/dashboard/admin'),
    teacher: () => this.request<TeacherDashboard>('/dashboard/teacher'),
    student: () => this.request<StudentDashboard>('/dashboard/student'),
    parent: () => this.request<ParentDashboard>('/dashboard/parent'),
    attendanceTrend: (params?: { days?: number }) => this.request<TrendData[]>('/dashboard/charts/attendance-trend', { params }),
    classComparison: () => this.request<ComparisonData[]>('/dashboard/charts/class-comparison'),
  };

  // Search endpoints
  search = {
    global: (q: string) => this.request<SearchResult[]>('/search/', { params: { q } }),
    students: (q: string) => this.request<Student[]>('/search/students', { params: { q } }),
    teachers: (q: string) => this.request<Teacher[]>('/search/teachers', { params: { q } }),
  };
}

export const api = new ApiClient();
export default api;
