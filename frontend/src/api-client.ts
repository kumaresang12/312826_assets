import type {
  LoginRequest,
  LoginResponse,
  PasswordResetRequest,
  PasswordReset,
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
  Holiday,
  HolidayCreate,
  HolidayUpdate,
  Leave,
  LeaveCreate,
  LeaveApprove,
  LeaveReject,
  Notification,
  Settings,
  SettingsUpdate,
  StudentReport,
  ClassReport,
  ConsecutiveAbsenceReport,
  TeacherSubmissionReport,
  PaginatedResponse,
  MessageResponse,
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

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BASE}/api${endpoint}`;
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
      const error = await response.json().catch(() => ({ detail: 'Request failed' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async login(data: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    this.setToken(response.token);
    return response;
  }

  async logout(): Promise<MessageResponse> {
    const response = await this.request<MessageResponse>('/auth/logout', {
      method: 'POST',
    });
    this.setToken(null);
    return response;
  }

  async passwordResetRequest(data: PasswordResetRequest): Promise<MessageResponse> {
    return this.request<MessageResponse>('/auth/password-reset-request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async passwordReset(data: PasswordReset): Promise<MessageResponse> {
    return this.request<MessageResponse>('/auth/password-reset', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Users
  async getCurrentUser(): Promise<User> {
    return this.request<User>('/users/me');
  }

  async updateProfile(data: { name?: string; email?: string }): Promise<User> {
    return this.request<User>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateCurrentUser(data: Partial<User>): Promise<User> {
    return this.request<User>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  // Students
  async getStudents(params?: {
    class_id?: string;
    section?: string;
    search?: string;
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Student>> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<PaginatedResponse<Student>>(`/students?${query}`);
  }

  async getStudent(id: string): Promise<Student> {
    return this.request<Student>(`/students/${id}`);
  }

  async createStudent(data: StudentCreate): Promise<Student> {
    return this.request<Student>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateStudent(id: string, data: StudentUpdate): Promise<Student> {
    return this.request<Student>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteStudent(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/students/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkImportStudents(students: StudentCreate[]): Promise<MessageResponse> {
    return this.request<MessageResponse>('/students/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ students }),
    });
  }

  async transferStudent(id: string, data: StudentTransfer): Promise<Student> {
    return this.request<Student>(`/students/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Teachers
  async getTeachers(params?: {
    department?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Teacher>> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<PaginatedResponse<Teacher>>(`/teachers?${query}`);
  }

  async getTeacher(id: string): Promise<Teacher> {
    return this.request<Teacher>(`/teachers/${id}`);
  }

  async createTeacher(data: TeacherCreate): Promise<Teacher> {
    return this.request<Teacher>('/teachers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTeacher(id: string, data: TeacherUpdate): Promise<Teacher> {
    return this.request<Teacher>(`/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTeacher(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/teachers/${id}`, {
      method: 'DELETE',
    });
  }

  // Classes
  async getClasses(): Promise<Class[]> {
    return this.request<Class[]>('/classes');
  }

  async getClass(id: string): Promise<Class> {
    return this.request<Class>(`/classes/${id}`);
  }

  async createClass(data: ClassCreate): Promise<Class> {
    return this.request<Class>('/classes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateClass(id: string, data: ClassUpdate): Promise<Class> {
    return this.request<Class>(`/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteClass(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/classes/${id}`, {
      method: 'DELETE',
    });
  }

  async getClassStudents(id: string, section?: string): Promise<Student[]> {
    const query = section ? `?section=${section}` : '';
    return this.request<Student[]>(`/classes/${id}/students${query}`);
  }

  // Subjects
  async getSubjects(): Promise<Subject[]> {
    return this.request<Subject[]>('/subjects');
  }

  async getSubject(id: string): Promise<Subject> {
    return this.request<Subject>(`/subjects/${id}`);
  }

  async createSubject(data: SubjectCreate): Promise<Subject> {
    return this.request<Subject>('/subjects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateSubject(id: string, data: SubjectUpdate): Promise<Subject> {
    return this.request<Subject>(`/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteSubject(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/subjects/${id}`, {
      method: 'DELETE',
    });
  }

  // Attendance
  async getAttendance(params?: {
    class_id?: string;
    section?: string;
    subject_id?: string;
    date?: string;
  }): Promise<AttendanceRecord[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<AttendanceRecord[]>(`/attendance?${query}`);
  }

  async submitAttendance(data: AttendanceCreate): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createAttendance(data: AttendanceCreate): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateAttendance(id: string, data: AttendanceUpdate): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>(`/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getAttendanceHistory(params?: {
    class_id?: string;
    section?: string;
    student_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<AttendanceRecord[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<AttendanceRecord[]>(`/attendance/history?${query}`);
  }

  async saveAttendanceDraft(data: AttendanceCreate): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>('/attendance/draft', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getAttendanceAudit(params?: {
    attendance_id?: string;
    student_id?: string;
  }): Promise<AttendanceAudit[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<AttendanceAudit[]>(`/attendance/audit?${query}`);
  }

  async lockAttendance(id: string): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>(`/attendance/${id}/lock`, {
      method: 'POST',
    });
  }

  async unlockAttendance(id: string): Promise<AttendanceRecord> {
    return this.request<AttendanceRecord>(`/attendance/${id}/unlock`, {
      method: 'POST',
    });
  }

  // Timetables
  async getTimetables(): Promise<Timetable[]> {
    return this.request<Timetable[]>('/timetables');
  }

  async getTimetable(classId: string, section: string): Promise<Timetable> {
    return this.request<Timetable>(`/timetables/class/${classId}?section=${section}`);
  }

  async getTimetableById(id: string): Promise<Timetable> {
    return this.request<Timetable>(`/timetables/${id}`);
  }

  async createTimetable(data: TimetableCreate): Promise<Timetable> {
    return this.request<Timetable>('/timetables', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateTimetable(id: string, data: TimetableUpdate): Promise<Timetable> {
    return this.request<Timetable>(`/timetables/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTimetable(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/timetables/${id}`, {
      method: 'DELETE',
    });
  }

  async getTimetablesByClass(classId: string): Promise<Timetable[]> {
    return this.request<Timetable[]>(`/timetables/class/${classId}`);
  }

  async getTimetablesByTeacher(teacherId: string): Promise<Timetable[]> {
    return this.request<Timetable[]>(`/timetables/teacher/${teacherId}`);
  }

  // Holidays
  async getHolidays(): Promise<Holiday[]> {
    return this.request<Holiday[]>('/holidays');
  }

  async getHoliday(id: string): Promise<Holiday> {
    return this.request<Holiday>(`/holidays/${id}`);
  }

  async createHoliday(data: HolidayCreate): Promise<Holiday> {
    return this.request<Holiday>('/holidays', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateHoliday(id: string, data: HolidayUpdate): Promise<Holiday> {
    return this.request<Holiday>(`/holidays/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteHoliday(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/holidays/${id}`, {
      method: 'DELETE',
    });
  }

  // Leaves
  async getLeaves(params?: {
    status?: string;
    student_id?: string;
  }): Promise<Leave[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<Leave[]>(`/leaves?${query}`);
  }

  async getLeave(id: string): Promise<Leave> {
    return this.request<Leave>(`/leaves/${id}`);
  }

  async applyLeave(data: LeaveCreate): Promise<Leave> {
    return this.request<Leave>('/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createLeave(data: LeaveCreate): Promise<Leave> {
    return this.request<Leave>('/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async approveLeave(id: string, data: LeaveApprove): Promise<Leave> {
    return this.request<Leave>(`/leaves/${id}/approve`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async rejectLeave(id: string, data: LeaveReject): Promise<Leave> {
    return this.request<Leave>(`/leaves/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Notifications
  async getNotifications(): Promise<Notification[]> {
    return this.request<Notification[]>('/notifications');
  }

  async markNotificationRead(id: string): Promise<Notification> {
    return this.request<Notification>(`/notifications/${id}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsRead(): Promise<MessageResponse> {
    return this.request<MessageResponse>('/notifications/read-all', {
      method: 'PUT',
    });
  }

  // Reports
  async getStudentReport(id: string, params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<StudentReport> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<StudentReport>(`/reports/student/${id}?${query}`);
  }

  async getClassReport(id: string, params?: {
    section?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<ClassReport> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<ClassReport>(`/reports/class/${id}?${query}`);
  }

  async getConsecutiveAbsences(threshold?: number): Promise<ConsecutiveAbsenceReport[]> {
    const query = threshold ? `?threshold=${threshold}` : '';
    return this.request<ConsecutiveAbsenceReport[]>(`/reports/consecutive-absences${query}`);
  }

  async getTeacherSubmissionReport(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<TeacherSubmissionReport[]> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return this.request<TeacherSubmissionReport[]>(`/reports/teacher-submission?${query}`);
  }

  // Settings
  async getSettings(): Promise<Settings> {
    return this.request<Settings>('/settings');
  }

  async updateSettings(data: SettingsUpdate): Promise<Settings> {
    return this.request<Settings>('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Health
  async healthCheck(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/health');
  }
}

export const apiClient = new ApiClient();
