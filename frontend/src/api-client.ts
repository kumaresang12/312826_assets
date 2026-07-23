import type {
  AdminDashboard,
  Attendance,
  AttendanceCreate,
  AttendanceUpdate,
  AttendanceUnlockRequest,
  BulkImportResponse,
  Class,
  ClassCreate,
  ClassUpdate,
  ClassAttendanceReport,
  ConsecutiveAbsenceReport,
  ExportRequest,
  Holiday,
  HolidayCreate,
  HolidayUpdate,
  LeaveCreate,
  LeaveRejectionRequest,
  LeaveRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  PaginatedResponse,
  Parent,
  ParentCreate,
  ParentDashboard,
  ParentUpdate,
  PasswordResetConfirm,
  PasswordResetRequest,
  PeriodConfig,
  Section,
  SectionCreate,
  Student,
  StudentAttendanceReport,
  StudentAttendanceSummary,
  StudentCreate,
  StudentDashboard,
  StudentTransferRequest,
  StudentUpdate,
  Subject,
  SubjectCreate,
  SubjectUpdate,
  AssignTeacherRequest,
  Teacher,
  TeacherCreate,
  TeacherDashboard,
  TeacherSubmissionReport,
  TeacherUpdate,
  TimetableEntry,
  TimetableEntryCreate,
  TimetableEntryUpdate,
  User,
  UserCreate,
  UserUpdate,
  UserStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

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

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BASE}/api${endpoint}`;
    const token = this.getToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
      const error: ApiError = await response.json().catch(() => ({
        detail: 'An error occurred',
        status: response.status,
      }));
      throw error;
    }

    if (response.status === 204) return undefined as T;
    return response.json();
  }

  // ============== Auth ==============
  
  login(data: LoginRequest): Promise<LoginResponse> {
    return this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  logout(): Promise<MessageResponse> {
    return this.request<MessageResponse>('/auth/logout', { method: 'POST' });
  }

  getCurrentUser(): Promise<User> {
    return this.request<User>('/auth/me');
  }

  requestPasswordReset(data: PasswordResetRequest): Promise<MessageResponse> {
    return this.request<MessageResponse>('/auth/password-reset', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  confirmPasswordReset(data: PasswordResetConfirm): Promise<MessageResponse> {
    return this.request<MessageResponse>('/auth/password-reset/confirm', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============== Dashboard ==============
  
  getAdminDashboard(): Promise<AdminDashboard> {
    return this.request<AdminDashboard>('/dashboard/admin');
  }

  getTeacherDashboard(): Promise<TeacherDashboard> {
    return this.request<TeacherDashboard>('/dashboard/teacher');
  }

  getStudentDashboard(): Promise<StudentDashboard> {
    return this.request<StudentDashboard>('/dashboard/student');
  }

  getParentDashboard(): Promise<ParentDashboard> {
    return this.request<ParentDashboard>('/dashboard/parent');
  }

  // ============== Users ==============
  
  getUsers(params?: { 
    role?: string; 
    status?: string; 
    search?: string; 
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<User>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<User>>(`/users?${query}`);
  }

  getUser(id: string): Promise<User> {
    return this.request<User>(`/users/${id}`);
  }

  createUser(data: UserCreate): Promise<User> {
    return this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateUser(id: string, data: UserUpdate): Promise<User> {
    return this.request<User>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteUser(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/users/${id}`, { method: 'DELETE' });
  }

  updateUserStatus(id: string, status: UserStatus): Promise<User> {
    return this.request<User>(`/users/${id}/status?status=${status}`, { method: 'PUT' });
  }

  // ============== Students ==============
  
  getStudents(params?: {
    class_id?: string;
    section_id?: string;
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Student>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Student>>(`/students?${query}`);
  }

  getStudent(id: string): Promise<Student> {
    return this.request<Student>(`/students/${id}`);
  }

  createStudent(data: StudentCreate): Promise<Student> {
    return this.request<Student>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateStudent(id: string, data: StudentUpdate): Promise<Student> {
    return this.request<Student>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteStudent(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/students/${id}`, { method: 'DELETE' });
  }

  transferStudent(id: string, data: StudentTransferRequest): Promise<Student> {
    return this.request<Student>(`/students/${id}/transfer`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============== Teachers ==============
  
  getTeachers(params?: {
    department?: string;
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Teacher>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Teacher>>(`/teachers?${query}`);
  }

  getTeacher(id: string): Promise<Teacher> {
    return this.request<Teacher>(`/teachers/${id}`);
  }

  createTeacher(data: TeacherCreate): Promise<Teacher> {
    return this.request<Teacher>('/teachers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateTeacher(id: string, data: TeacherUpdate): Promise<Teacher> {
    return this.request<Teacher>(`/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteTeacher(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/teachers/${id}`, { method: 'DELETE' });
  }

  resetTeacherPassword(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/teachers/${id}/reset-password`, { method: 'POST' });
  }

  // ============== Parents ==============
  
  getParents(params?: {
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Parent>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Parent>>(`/parents?${query}`);
  }

  getParent(id: string): Promise<Parent> {
    return this.request<Parent>(`/parents/${id}`);
  }

  createParent(data: ParentCreate): Promise<Parent> {
    return this.request<Parent>('/parents', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateParent(id: string, data: ParentUpdate): Promise<Parent> {
    return this.request<Parent>(`/parents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  getParentChildren(id: string): Promise<Array<{
    id: string;
    name: string;
    class_id: string;
    class_name: string;
    section_id: string;
    section_name: string;
  }>> {
    return this.request(`/parents/${id}/children`);
  }

  // ============== Classes ==============
  
  getClasses(params?: {
    academic_year?: string;
    status?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Class>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Class>>(`/classes?${query}`);
  }

  getClass(id: string): Promise<Class> {
    return this.request<Class>(`/classes/${id}`);
  }

  createClass(data: ClassCreate): Promise<Class> {
    return this.request<Class>('/classes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateClass(id: string, data: ClassUpdate): Promise<Class> {
    return this.request<Class>(`/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteClass(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/classes/${id}`, { method: 'DELETE' });
  }

  createSection(classId: string, data: SectionCreate): Promise<Section> {
    return this.request<Section>(`/classes/${classId}/sections`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateSection(classId: string, sectionId: string, data: Partial<SectionCreate>): Promise<Section> {
    return this.request<Section>(`/classes/${classId}/sections/${sectionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteSection(classId: string, sectionId: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/classes/${classId}/sections/${sectionId}`, { method: 'DELETE' });
  }

  // ============== Subjects ==============
  
  getSubjects(params?: {
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Subject>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Subject>>(`/subjects?${query}`);
  }

  getSubject(id: string): Promise<Subject> {
    return this.request<Subject>(`/subjects/${id}`);
  }

  createSubject(data: SubjectCreate): Promise<Subject> {
    return this.request<Subject>('/subjects', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateSubject(id: string, data: SubjectUpdate): Promise<Subject> {
    return this.request<Subject>(`/subjects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteSubject(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/subjects/${id}`, { method: 'DELETE' });
  }

  assignTeacher(subjectId: string, data: AssignTeacherRequest): Promise<Subject> {
    return this.request<Subject>(`/subjects/${subjectId}/assign-teacher`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============== Attendance ==============
  
  getAttendance(params?: {
    date?: string;
    class_id?: string;
    section_id?: string;
    subject_id?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Attendance>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Attendance>>(`/attendance?${query}`);
  }

  getAttendanceById(id: string): Promise<Attendance> {
    return this.request<Attendance>(`/attendance/${id}`);
  }

  createAttendance(data: AttendanceCreate): Promise<Attendance> {
    return this.request<Attendance>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  submitAttendance(data: AttendanceCreate): Promise<Attendance> {
    return this.request<Attendance>('/attendance', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  bulkImportStudents(file: File): Promise<BulkImportResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.request<BulkImportResponse>('/students/bulk-import', {
      method: 'POST',
      body: formData as unknown as BodyInit,
    });
  }

  updateAttendance(id: string, data: AttendanceUpdate): Promise<Attendance> {
    return this.request<Attendance>(`/attendance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  getClassAttendance(classId: string, params?: {
    section_id?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Attendance>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Attendance>>(`/attendance/class/${classId}?${query}`);
  }

  getStudentAttendance(studentId: string, params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<StudentAttendanceSummary> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<StudentAttendanceSummary>(`/attendance/student/${studentId}?${query}`);
  }

  unlockAttendance(id: string, data: AttendanceUnlockRequest): Promise<Attendance> {
    return this.request<Attendance>(`/attendance/${id}/unlock`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ============== Leave ==============
  
  getLeaveRequests(params?: {
    status?: string;
    student_id?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LeaveRequest>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<LeaveRequest>>(`/leave?${query}`);
  }

  getLeaveRequest(id: string): Promise<LeaveRequest> {
    return this.request<LeaveRequest>(`/leave/${id}`);
  }

  createLeaveRequest(data: LeaveCreate): Promise<LeaveRequest> {
    return this.request<LeaveRequest>('/leave', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  getPendingLeaveRequests(params?: {
    class_id?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LeaveRequest>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<LeaveRequest>>(`/leave/pending?${query}`);
  }

  getStudentLeaveRequests(studentId: string, params?: {
    status?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<LeaveRequest>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<LeaveRequest>>(`/leave/student/${studentId}?${query}`);
  }

  approveLeave(id: string): Promise<LeaveRequest> {
    return this.request<LeaveRequest>(`/leave/${id}/approve`, { method: 'PUT' });
  }

  rejectLeave(id: string, data: LeaveRejectionRequest): Promise<LeaveRequest> {
    return this.request<LeaveRequest>(`/leave/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // ============== Holidays ==============
  
  getHolidays(params?: {
    holiday_type?: string;
    start_date?: string;
    end_date?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Holiday>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<Holiday>>(`/holidays?${query}`);
  }

  getHoliday(id: string): Promise<Holiday> {
    return this.request<Holiday>(`/holidays/${id}`);
  }

  createHoliday(data: HolidayCreate): Promise<Holiday> {
    return this.request<Holiday>('/holidays', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateHoliday(id: string, data: HolidayUpdate): Promise<Holiday> {
    return this.request<Holiday>(`/holidays/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteHoliday(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/holidays/${id}`, { method: 'DELETE' });
  }

  // ============== Timetable ==============
  
  getTimetable(params?: {
    class_id?: string;
    section_id?: string;
    teacher_id?: string;
    day_of_week?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<TimetableEntry>> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<PaginatedResponse<TimetableEntry>>(`/timetable?${query}`);
  }

  getPeriodConfig(): Promise<PeriodConfig[]> {
    return this.request<PeriodConfig[]>('/timetable/periods');
  }

  getClassTimetable(classId: string, sectionId?: string): Promise<TimetableEntry[]> {
    const query = sectionId ? `?section_id=${sectionId}` : '';
    return this.request<TimetableEntry[]>(`/timetable/class/${classId}${query}`);
  }

  getTeacherTimetable(teacherId: string): Promise<TimetableEntry[]> {
    return this.request<TimetableEntry[]>(`/timetable/teacher/${teacherId}`);
  }

  createTimetableEntry(data: TimetableEntryCreate): Promise<TimetableEntry> {
    return this.request<TimetableEntry>('/timetable', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  updateTimetableEntry(id: string, data: TimetableEntryUpdate): Promise<TimetableEntry> {
    return this.request<TimetableEntry>(`/timetable/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  deleteTimetableEntry(id: string): Promise<MessageResponse> {
    return this.request<MessageResponse>(`/timetable/${id}`, { method: 'DELETE' });
  }

  // ============== Reports ==============
  
  getStudentAttendanceReport(params: {
    student_id: string;
    start_date: string;
    end_date: string;
    subject_id?: string;
  }): Promise<StudentAttendanceReport> {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<StudentAttendanceReport>(`/reports/student-attendance?${query}`);
  }

  getClassAttendanceReport(params: {
    class_id: string;
    start_date: string;
    end_date: string;
    section_id?: string;
  }): Promise<ClassAttendanceReport> {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<ClassAttendanceReport>(`/reports/class-attendance?${query}`);
  }

  getConsecutiveAbsenceReport(params?: {
    threshold_days?: number;
    class_id?: string;
  }): Promise<ConsecutiveAbsenceReport> {
    const query = new URLSearchParams(
      Object.entries(params || {}).filter(([, v]) => v != null).map(([k, v]) => [k, String(v)])
    ).toString();
    return this.request<ConsecutiveAbsenceReport>(`/reports/consecutive-absence?${query}`);
  }

  getTeacherSubmissionReport(params: {
    start_date: string;
    end_date: string;
  }): Promise<TeacherSubmissionReport> {
    const query = new URLSearchParams(params).toString();
    return this.request<TeacherSubmissionReport>(`/reports/teacher-submission?${query}`);
  }

  exportReport(data: ExportRequest): Promise<MessageResponse> {
    return this.request<MessageResponse>('/reports/export', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiClient();
