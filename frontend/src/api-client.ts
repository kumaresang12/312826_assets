import type {
  BulkRequestRequest,
  BulkRequestResponse,
  CategoryCreateRequest,
  CategoryResponse,
  CategoryUpdateRequest,
  CommentCreateRequest,
  CommentResponse,
  DashboardResponse,
  GeneralSettings,
  LoginRequest,
  LoginResponse,
  NotificationPreferences,
  PaginatedRequestsResponse,
  Priority,
  ReportExportResponse,
  ReportsResponse,
  RequestStatus,
  ServiceRequestCreateRequest,
  ServiceRequestCreateResponse,
  ServiceRequestDetailResponse,
  ServiceRequestUpdateRequest,
  ServiceRequestUpdateResponse,
  SettingsResponse,
  SLARuleResponse,
  SLARulesUpdateRequest,
  SuccessResponse,
  UserCreateRequest,
  UserResponse,
  UserUpdateRequest,
  UserUpdateResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("serviceDeskToken");
  const response = await fetch(`${BASE}/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw payload ?? { error: { code: "HTTP_ERROR", message: `Request failed with status ${response.status}` } };
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

function qs(params: Record<string, string | number | boolean | null | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  });
  const built = query.toString();
  return built ? `?${built}` : "";
}

export const login = (payload: LoginRequest) => apiRequest<LoginResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) });
export const logout = () => apiRequest<SuccessResponse>("/auth/logout", { method: "POST" });
export const getMe = () => apiRequest<UserResponse>("/auth/me");
export const getDashboard = () => apiRequest<DashboardResponse>("/dashboard");
export const getRequests = (filters: { mine?: boolean; page?: number; pageSize?: number; search?: string; status?: RequestStatus; priority?: Priority; categoryId?: string; sort?: string; direction?: string } = {}) => apiRequest<PaginatedRequestsResponse>(`/requests${qs(filters)}`);
export const createRequest = (payload: ServiceRequestCreateRequest) => apiRequest<ServiceRequestCreateResponse>("/requests", { method: "POST", body: JSON.stringify(payload) });
export const bulkRequests = (payload: BulkRequestRequest) => apiRequest<BulkRequestResponse>("/requests/bulk", { method: "POST", body: JSON.stringify(payload) });
export const getRequest = (id: string) => apiRequest<ServiceRequestDetailResponse>(`/requests/${id}`);
export const updateRequest = (id: string, payload: ServiceRequestUpdateRequest) => apiRequest<ServiceRequestUpdateResponse>(`/requests/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const addComment = (id: string, payload: CommentCreateRequest) => apiRequest<CommentResponse>(`/requests/${id}/comments`, { method: "POST", body: JSON.stringify(payload) });
export const getReports = () => apiRequest<ReportsResponse>("/reports");
export const exportReports = () => apiRequest<ReportExportResponse>("/reports/export");
export const getSettings = () => apiRequest<SettingsResponse>("/settings");
export const updateGeneralSettings = (payload: GeneralSettings) => apiRequest<GeneralSettings>("/settings/general", { method: "PATCH", body: JSON.stringify(payload) });
export const getCategories = () => apiRequest<CategoryResponse[]>("/settings/categories");
export const createCategory = (payload: CategoryCreateRequest) => apiRequest<CategoryResponse>("/settings/categories", { method: "POST", body: JSON.stringify(payload) });
export const updateCategory = (id: string, payload: CategoryUpdateRequest) => apiRequest<CategoryResponse>(`/settings/categories/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
export const deleteCategory = (id: string) => apiRequest<void>(`/settings/categories/${id}`, { method: "DELETE" });
export const getSlaRules = () => apiRequest<SLARuleResponse[]>("/settings/sla-rules");
export const updateSlaRules = (payload: SLARulesUpdateRequest) => apiRequest<SLARuleResponse[]>("/settings/sla-rules", { method: "PATCH", body: JSON.stringify(payload) });
export const updateNotifications = (payload: NotificationPreferences) => apiRequest<NotificationPreferences>("/settings/notifications", { method: "PATCH", body: JSON.stringify(payload) });
export const getUsers = () => apiRequest<UserResponse[]>("/users");
export const createUser = (payload: UserCreateRequest) => apiRequest<UserResponse>("/users", { method: "POST", body: JSON.stringify(payload) });
export const updateUser = (id: string, payload: UserUpdateRequest) => apiRequest<UserUpdateResponse>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
