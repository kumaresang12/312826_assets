import type {
  User, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse,
  ProfileUpdateRequest, ChangePasswordRequest,
  Student, StudentCreate, StudentUpdate, StudentListResponse,
  Teacher, TeacherCreate, TeacherUpdate, TeacherListResponse, TeacherAssignment,
  Parent, ParentCreate, ParentUpdate, ParentListResponse,
  Class, ClassCreate, ClassUpdate, ClassListResponse, SectionCreate,
  Subject, SubjectCreate, SubjectUpdate, SubjectListResponse,
  TimetableEntry, TimetableEntryCreate, TimetableResponse,
  AcademicYear, Holiday, CalendarEvent, CalendarResponse,
  AttendanceRecord, ClassAttendanceResponse, BulkAttendanceRequest,
  StudentAttendanceSummary, SubjectAttendanceSummary,
  LeaveApplication, LeaveApplicationCreate, LeaveApplicationListResponse, LeaveBalanceResponse,
  NotificationListResponse,
  Announcement, AnnouncementCreate, AnnouncementListResponse,
  SchoolSettings, AttendanceRules,
  AdminDashboard, TeacherDashboard, StudentDashboard, ParentDashboard,
  SearchResponse, DailyReport, MonthlyReport, ApiError
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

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

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined | null>): string {
    const url = new URL(`${BASE}/api${endpoint}`, window.location.origin);
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, String(value));
        }
      });
    }
    return url.toString();
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, params?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    const url = this.buildUrl(endpoint, params);
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        detail: `Request failed with status ${response.status}`,
      }));
      throw error;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  get<T>(endpoint: string, params?: Record<string, string | number | boolean | undefined | null>): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' }, params);
  }

  post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();

// Auth API
export const authApi = {
  register: (data: RegisterRequest) => apiClient.post<RegisterResponse>('/auth/register', data),
  verifyOtp: (data: { email: string; otp: string }) => apiClient.post<{ message: string }>('/auth/verify-otp', data),
  login: (data: LoginRequest) => apiClient.post<LoginResponse>('/auth/login', data),
  logout: () => apiClient.post<{ message: string }>('/auth/logout'),
  forgotPassword: (data: { email: string }) => apiClient.post<{ message: string }>('/auth/forgot-password', data),
  resetPassword: (data: { email: string; otp: string; new_password: string }) => apiClient.post<{ message: string }>('/auth/reset-password', data),
  changePassword: (data: ChangePasswordRequest) => apiClient.post<{ message: string }>('/auth/change-password', data),
  getMe: () => apiClient.get<User>('/auth/me'),
  updateProfile: (data: ProfileUpdateRequest) => apiClient.put<User>('/auth/profile', data),
};

// Students API
export const studentsApi = {
  list: (params?: { class_id?: string; section_id?: string; search?: string; page?: number; page_size?: number }) =>
    apiClient.get<StudentListResponse>('/students', params),
  get: (id: string) => apiClient.get<Student>(`/students/${id}`),
  create: (data: StudentCreate) => apiClient.post<Student>('/students', data),
  update: (id: string, data: StudentUpdate) => apiClient.put<Student>(`/students/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/students/${id}`),
  bulkImport: (data: { students: StudentCreate[] }) => apiClient.post<{ success_count: number; error_count: number; errors: unknown[] }>('/students/bulk-import', data),
  promote: (id: string, data: { target_class_id: string; target_section_id: string }) => apiClient.post<Student>(`/students/${id}/promote`, data),
  transfer: (id: string, data: { target_section_id: string; effective_date: string }) => apiClient.post<Student>(`/students/${id}/transfer`, data),
};

// Teachers API
export const teachersApi = {
  list: () => apiClient.get<TeacherListResponse>('/teachers'),
  get: (id: string) => apiClient.get<Teacher>(`/teachers/${id}`),
  create: (data: TeacherCreate) => apiClient.post<Teacher>('/teachers', data),
  update: (id: string, data: TeacherUpdate) => apiClient.put<Teacher>(`/teachers/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/teachers/${id}`),
  updateAssignments: (id: string, data: { assignments: TeacherAssignment[] }) =>
    apiClient.put<Teacher>(`/teachers/${id}/assignments`, data),
};

// Parents API
export const parentsApi = {
  list: () => apiClient.get<ParentListResponse>('/parents'),
  get: (id: string) => apiClient.get<Parent>(`/parents/${id}`),
  create: (data: ParentCreate) => apiClient.post<Parent>('/parents', data),
  update: (id: string, data: ParentUpdate) => apiClient.put<Parent>(`/parents/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/parents/${id}`),
  linkStudent: (id: string, data: { student_id: string; is_primary?: boolean }) => apiClient.post<Parent>(`/parents/${id}/link-student`, data),
  unlinkStudent: (id: string, studentId: string) => apiClient.delete<void>(`/parents/${id}/unlink-student/${studentId}`),
};

// Classes API
export const classesApi = {
  list: () => apiClient.get<ClassListResponse>('/classes'),
  get: (id: string) => apiClient.get<Class>(`/classes/${id}`),
  create: (data: ClassCreate) => apiClient.post<Class>('/classes', data),
  update: (id: string, data: ClassUpdate) => apiClient.put<Class>(`/classes/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/classes/${id}`),
  addSection: (id: string, data: SectionCreate) => apiClient.post<Class>(`/classes/${id}/sections`, data),
  removeSection: (classId: string, sectionId: string) => apiClient.delete<void>(`/classes/${classId}/sections/${sectionId}`),
};

// Subjects API
export const subjectsApi = {
  list: () => apiClient.get<SubjectListResponse>('/subjects'),
  get: (id: string) => apiClient.get<Subject>(`/subjects/${id}`),
  create: (data: SubjectCreate) => apiClient.post<Subject>('/subjects', data),
  update: (id: string, data: SubjectUpdate) => apiClient.put<Subject>(`/subjects/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/subjects/${id}`),
  assign: (id: string, data: { class_id: string; section_id: string; teacher_id: string }) =>
    apiClient.post<void>(`/subjects/${id}/assign`, data),
};

// Timetable API
export const timetableApi = {
  list: () => apiClient.get<TimetableEntry[]>('/timetable'),
  getByClassSection: (classId: string, sectionId: string) =>
    apiClient.get<TimetableResponse>(`/timetable/${classId}/${sectionId}`),
  create: (data: TimetableEntryCreate) => apiClient.post<TimetableEntry>('/timetable', data),
  update: (id: string, data: Partial<TimetableEntryCreate>) => apiClient.put<TimetableEntry>(`/timetable/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/timetable/${id}`),
};

// Calendar API
export const calendarApi = {
  get: () => apiClient.get<CalendarResponse>('/calendar'),
  getAcademicYear: () => apiClient.get<AcademicYear>('/calendar/academic-year'),
  setAcademicYear: (data: { name: string; start_date: string; end_date: string; is_current?: boolean }) =>
    apiClient.post<AcademicYear>('/calendar/academic-year', data),
  listHolidays: () => apiClient.get<Holiday[]>('/calendar/holidays'),
  createHoliday: (data: { name: string; start_date: string; end_date: string; type: string }) =>
    apiClient.post<Holiday>('/calendar/holidays', data),
  updateHoliday: (id: string, data: Partial<{ name: string; start_date: string; end_date: string; type: string }>) =>
    apiClient.put<Holiday>(`/calendar/holidays/${id}`, data),
  deleteHoliday: (id: string) => apiClient.delete<void>(`/calendar/holidays/${id}`),
  listEvents: () => apiClient.get<CalendarEvent[]>('/calendar/events'),
  createEvent: (data: { name: string; description?: string; start_date: string; end_date: string; event_type: string }) =>
    apiClient.post<CalendarEvent>('/calendar/events', data),
  updateEvent: (id: string, data: Partial<{ name: string; description?: string; start_date: string; end_date: string; event_type: string }>) =>
    apiClient.put<CalendarEvent>(`/calendar/events/${id}`, data),
  deleteEvent: (id: string) => apiClient.delete<void>(`/calendar/events/${id}`),
};

// Attendance API
export const attendanceApi = {
  list: (params?: { class_id?: string; section_id?: string; date?: string; subject_id?: string }) =>
    apiClient.get<AttendanceRecord[]>('/attendance', params),
  getByClassSectionDate: (classId: string, sectionId: string, date: string) =>
    apiClient.get<ClassAttendanceResponse>(`/attendance/${classId}/${sectionId}/${date}`),
  mark: (data: { student_id: string; date: string; status: string; subject_id?: string; arrival_time?: string; remarks?: string }) =>
    apiClient.post<AttendanceRecord>('/attendance/mark', data),
  bulkMark: (data: BulkAttendanceRequest) => apiClient.post<ClassAttendanceResponse>('/attendance/bulk-mark', data),
  saveDraft: (data: BulkAttendanceRequest) => apiClient.post<ClassAttendanceResponse>('/attendance/save-draft', data),
  submit: (data: { class_id: string; section_id: string; date: string; subject_id?: string }) =>
    apiClient.post<ClassAttendanceResponse>('/attendance/submit', data),
  edit: (id: string, data: { status: string; reason: string; arrival_time?: string; remarks?: string }) =>
    apiClient.put<AttendanceRecord>(`/attendance/${id}`, data),
  unlock: (id: string) => apiClient.post<AttendanceRecord>(`/attendance/${id}/unlock`),
  getAuditLog: (params?: { attendance_id?: string }) =>
    apiClient.get<{ id: string; attendance_id: string; changed_by: string; changed_by_name: string; previous_status: string; new_status: string; reason: string; changed_at: string }[]>('/attendance/audit-log', params),
  getStudentAttendance: (studentId: string, params?: { start_date?: string; end_date?: string }) =>
    apiClient.get<AttendanceRecord[]>(`/attendance/student/${studentId}`, params),
  getStudentSummary: (studentId: string) => apiClient.get<StudentAttendanceSummary>(`/attendance/student/${studentId}/summary`),
  getStudentSubjectWise: (studentId: string) =>
    apiClient.get<SubjectAttendanceSummary[]>(`/attendance/student/${studentId}/subject-wise`),
};

// Leave API
export const leaveApi = {
  listApplications: (params?: { status?: string; user_id?: string }) =>
    apiClient.get<LeaveApplicationListResponse>('/leave/applications', params),
  getApplication: (id: string) => apiClient.get<LeaveApplication>(`/leave/applications/${id}`),
  createApplication: (data: LeaveApplicationCreate) => apiClient.post<LeaveApplication>('/leave/applications', data),
  updateApplication: (id: string, data: Partial<LeaveApplicationCreate>) =>
    apiClient.put<LeaveApplication>(`/leave/applications/${id}`, data),
  deleteApplication: (id: string) => apiClient.delete<void>(`/leave/applications/${id}`),
  approveApplication: (id: string, data?: { remarks?: string }) =>
    apiClient.post<LeaveApplication>(`/leave/applications/${id}/approve`, data),
  rejectApplication: (id: string, data: { remarks: string }) =>
    apiClient.post<LeaveApplication>(`/leave/applications/${id}/reject`, data),
  getBalance: (userId: string) => apiClient.get<LeaveBalanceResponse>(`/leave/balance/${userId}`),
  updateBalance: (userId: string, data: LeaveBalanceResponse) =>
    apiClient.put<LeaveBalanceResponse>(`/leave/balance/${userId}`, data),
};

// Reports API
export const reportsApi = {
  getDaily: (params: { date?: string; start_date?: string; end_date?: string; class_id?: string; section_id?: string }) =>
    apiClient.get<DailyReport>('/reports/attendance/daily', params),
  getWeekly: (params: { start_date?: string; end_date?: string; class_id?: string; section_id?: string }) =>
    apiClient.get<{ week_start: string; week_end: string; daily_breakdown: DailyReport[]; weekly_average: number }>('/reports/attendance/weekly', params),
  getMonthly: (params: { start_date?: string; end_date?: string; month?: number; year?: number; class_id?: string; section_id?: string }) =>
    apiClient.get<MonthlyReport>('/reports/attendance/monthly', params),
  getYearly: (params: { year?: number; class_id?: string; section_id?: string }) =>
    apiClient.get<{ year: number; monthly_breakdown: { month: string; attendance_percentage: number }[]; yearly_average: number }>('/reports/attendance/yearly', params),
  getSubjectWise: (params: { class_id?: string; section_id?: string; subject_id?: string; start_date?: string; end_date?: string }) =>
    apiClient.get<{ subject_id: string; subject_name: string; total_periods: number; present_count: number; absent_count: number; attendance_percentage: number }[]>('/reports/attendance/subject-wise', params),
  getConsecutiveAbsences: (params?: { threshold?: number }) =>
    apiClient.get<{ threshold: number; students: { student_id: string; name: string; class_name: string; section_name: string; consecutive_days: number; dates: string[] }[] }>('/reports/consecutive-absences', params),
  getTeacherCompliance: () =>
    apiClient.get<{ teacher_id: string; teacher_name: string; assigned_classes: number; total_submissions_required: number; on_time_submissions: number; late_submissions: number; missing_submissions: number; compliance_percentage: number }[]>('/reports/teacher-compliance'),
};

// Notifications API
export const notificationsApi = {
  list: (params?: { page?: number; page_size?: number }) =>
    apiClient.get<NotificationListResponse>('/notifications', params),
  getUnreadCount: () => apiClient.get<{ count: number }>('/notifications/unread-count'),
  markAsRead: (id: string) => apiClient.put<void>(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.put<void>('/notifications/mark-all-read'),
};

// Announcements API
export const announcementsApi = {
  list: () => apiClient.get<AnnouncementListResponse>('/announcements'),
  get: (id: string) => apiClient.get<Announcement>(`/announcements/${id}`),
  create: (data: AnnouncementCreate) => apiClient.post<Announcement>('/announcements', data),
  update: (id: string, data: Partial<AnnouncementCreate>) => apiClient.put<Announcement>(`/announcements/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/announcements/${id}`),
};

// Settings API
export const settingsApi = {
  getSchool: () => apiClient.get<SchoolSettings>('/settings/school'),
  updateSchool: (data: Partial<SchoolSettings>) => apiClient.put<SchoolSettings>('/settings/school', data),
  getAttendanceRules: () => apiClient.get<AttendanceRules>('/settings/attendance-rules'),
  updateAttendanceRules: (data: Partial<AttendanceRules>) =>
    apiClient.put<AttendanceRules>('/settings/attendance-rules', data),
};

// Dashboard API
export const dashboardApi = {
  getAdmin: () => apiClient.get<AdminDashboard>('/dashboard/admin'),
  getTeacher: () => apiClient.get<TeacherDashboard>('/dashboard/teacher'),
  getStudent: () => apiClient.get<StudentDashboard>('/dashboard/student'),
  getParent: () => apiClient.get<ParentDashboard>('/dashboard/parent'),
};

// Search API
export const searchApi = {
  search: (query: string, type?: string) => apiClient.get<SearchResponse>('/search', { q: query, type }),
};

export default apiClient;
