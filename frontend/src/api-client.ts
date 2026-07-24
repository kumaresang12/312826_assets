import type {
  AnnouncementRead,
  ApiResponse,
  AttendanceRecordInput,
  AttendanceRulesRead,
  AttendanceSessionRead,
  ClassRead,
  DashboardRead,
  HolidayRead,
  LeaveRead,
  LoginRequest,
  LoginResponse,
  NotificationRead,
  PageResponse,
  ParentRead,
  RegisterRequest,
  ReportRead,
  ReportRequest,
  Role,
  SchoolSettingsRead,
  SectionRead,
  StudentCreate,
  StudentRead,
  SubjectRead,
  TeacherRead,
  TimetableEntryRead,
  UserRead,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface ApiError {
  status: number;
  code: string;
  message: string;
  details: Record<string, unknown>;
}

function toQuery(query?: Record<string, string | number | boolean | null | undefined>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  const value = params.toString();
  return value ? `?${value}` : "";
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("serviceDeskToken");
  const response = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => ({ success: false, error: { message: "Invalid server response" } }))) as ApiResponse<T> & {
    error?: { code?: string; message?: string; details?: Record<string, unknown> };
  };

  if (!response.ok || payload.success === false) {
    if (response.status === 401) localStorage.removeItem("serviceDeskToken");
    const error: ApiError = {
      status: response.status,
      code: payload.error?.code ?? "API_ERROR",
      message: payload.error?.message ?? "Request failed",
      details: payload.error?.details ?? {},
    };
    throw error;
  }

  return payload.data;
}

export const authApi = {
  login: (data: LoginRequest) => apiRequest<LoginResponse>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  register: (data: RegisterRequest) => apiRequest<UserRead>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  me: () => apiRequest<UserRead>("/auth/me"),
  logout: () => apiRequest<boolean>("/auth/logout", { method: "POST" }),
};

export const dashboardApi = {
  get: (role: Role) => apiRequest<DashboardRead>(`/dashboards/${role.toLowerCase()}`),
};

export const studentsApi = {
  list: (query?: Record<string, string | number | undefined>) => apiRequest<PageResponse<StudentRead>>(`/students${toQuery(query)}`),
  create: (data: StudentCreate) => apiRequest<StudentRead>("/students", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<StudentCreate>) => apiRequest<StudentRead>(`/students/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  get: (id: string) => apiRequest<StudentRead>(`/students/${id}`),
};

export const teachersApi = {
  list: () => apiRequest<PageResponse<TeacherRead>>("/teachers"),
};

export const parentsApi = {
  list: () => apiRequest<PageResponse<ParentRead>>("/parents"),
};

export const academicApi = {
  classes: () => apiRequest<ClassRead[]>("/classes"),
  sections: () => apiRequest<SectionRead[]>("/sections"),
  subjects: () => apiRequest<SubjectRead[]>("/subjects"),
  timetables: () => apiRequest<TimetableEntryRead[]>("/timetables"),
};

export const attendanceApi = {
  listSessions: () => apiRequest<PageResponse<AttendanceSessionRead>>("/attendance/sessions"),
  createSession: (data: { date: string; classId: string; sectionId: string; subjectId: string; teacherId: string }) =>
    apiRequest<AttendanceSessionRead>("/attendance/sessions", { method: "POST", body: JSON.stringify(data) }),
  getSession: (id: string) => apiRequest<AttendanceSessionRead>(`/attendance/sessions/${id}`),
  saveDraft: (id: string, records: AttendanceRecordInput[]) =>
    apiRequest<AttendanceSessionRead>(`/attendance/sessions/${id}/draft`, { method: "POST", body: JSON.stringify({ records }) }),
  submit: (id: string, records: AttendanceRecordInput[]) =>
    apiRequest<AttendanceSessionRead>(`/attendance/sessions/${id}/submit`, { method: "POST", body: JSON.stringify({ records }) }),
};

export const leaveApi = {
  list: () => apiRequest<LeaveRead[]>("/leaves"),
  createStudent: (data: { type: "STUDENT"; studentId: string; startDate: string; endDate: string; reason: string }) =>
    apiRequest<LeaveRead>("/leaves/student", { method: "POST", body: JSON.stringify(data) }),
  approve: (id: string, comment: string) => apiRequest<LeaveRead>(`/leaves/${id}/approve`, { method: "POST", body: JSON.stringify({ comment }) }),
  holidays: () => apiRequest<HolidayRead[]>("/holidays"),
};

export const reportsApi = {
  attendance: (data: ReportRequest) => apiRequest<ReportRead>("/reports/attendance", { method: "POST", body: JSON.stringify(data) }),
};

export const notificationsApi = {
  list: () => apiRequest<NotificationRead[]>("/notifications"),
  readAll: () => apiRequest<boolean>("/notifications/read-all", { method: "POST" }),
  announcements: () => apiRequest<AnnouncementRead[]>("/announcements"),
};

export const settingsApi = {
  schoolProfile: () => apiRequest<SchoolSettingsRead>("/settings/school-profile"),
  updateSchoolProfile: (data: Partial<SchoolSettingsRead>) => apiRequest<SchoolSettingsRead>("/settings/school-profile", { method: "PUT", body: JSON.stringify(data) }),
  attendanceRules: () => apiRequest<AttendanceRulesRead>("/settings/attendance-rules"),
  updateAttendanceRules: (data: Partial<AttendanceRulesRead>) => apiRequest<AttendanceRulesRead>("/settings/attendance-rules", { method: "PUT", body: JSON.stringify(data) }),
};
