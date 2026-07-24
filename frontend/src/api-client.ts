import {
  LoginRequest,
  LoginResponse,
  UserPublic,
  UserInvite,
  UserPatch,
  UserInviteResponse,
  RequestCreate,
  RequestPatch,
  RequestOut,
  PaginatedRequests,
  ActivityLogEntry,
  RequestQueryParams,
  CommentCreate,
  CommentPatch,
  CommentOut,
  CategoryCreate,
  CategoryPatch,
  CategoryOut,
  SubCategoryCreate,
  SubCategoryOut,
  SLARuleCreate,
  SLARulePatch,
  SLARuleOut,
  ReportSummary,
  VolumeRow,
  CategoryVolumeRow,
  ResolutionTrendRow,
  AgentPerformanceRow,
  GeneralSettingsOut,
  GeneralSettingsPatch,
  NotificationPrefsOut,
  NotificationPrefsPatch,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { params?: Record<string, string | number | boolean | undefined> } = {}
): Promise<T> {
  const { params, ...fetchOptions } = options;
  const url = new URL(`${window.location.origin}${BASE}${path}`);
  
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        url.searchParams.set(k, String(v));
      }
    });
  }

  const token = sessionStorage.getItem("srt_token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url.toString(), {
    ...fetchOptions,
    headers,
  });

  if (res.status === 401) {
    sessionStorage.removeItem("srt_token");
    sessionStorage.removeItem("srt_user");
    window.location.href = `${BASE}/login`;
    throw new ApiError(401, "Session expired");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Unknown error" }));
    throw new ApiError(res.status, err.detail || "Request failed");
  }

  // Handle empty responses
  const text = await res.text();
  if (!text) {
    return {} as T;
  }
  
  return JSON.parse(text) as T;
}

// Auth API
export const authApi = {
  login: (body: LoginRequest) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  logout: () =>
    request<void>("/api/auth/logout", { method: "POST" }),
  
  me: () =>
    request<UserPublic>("/api/auth/me"),
};

// Requests API
export const requestsApi = {
  list: (params?: RequestQueryParams, signal?: AbortSignal) =>
    request<PaginatedRequests>("/api/requests", {
      params: params as Record<string, string | number | boolean | undefined>,
      signal,
    }),
  
  get: (id: string) =>
    request<RequestOut>(`/api/requests/${id}`),
  
  create: (body: RequestCreate) =>
    request<RequestOut>("/api/requests", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patch: (id: string, body: RequestPatch) =>
    request<RequestOut>(`/api/requests/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  getActivity: (id: string) =>
    request<ActivityLogEntry[]>(`/api/requests/${id}/activity`),
};

// Comments API
export const commentsApi = {
  list: (requestId: string) =>
    request<CommentOut[]>(`/api/requests/${requestId}/comments`),
  
  create: (requestId: string, body: CommentCreate) =>
    request<CommentOut>(`/api/requests/${requestId}/comments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patch: (requestId: string, commentId: string, body: CommentPatch) =>
    request<CommentOut>(`/api/requests/${requestId}/comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  delete: (requestId: string, commentId: string) =>
    request<void>(`/api/requests/${requestId}/comments/${commentId}`, {
      method: "DELETE",
    }),
};

// Users API
export const usersApi = {
  list: () =>
    request<UserPublic[]>("/api/users"),
  
  invite: (body: UserInvite) =>
    request<UserInviteResponse>("/api/users", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patch: (id: string, body: UserPatch) =>
    request<UserPublic>(`/api/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  listAgents: () =>
    request<UserPublic[]>("/api/users/agents"),
};

// Categories API
export const categoriesApi = {
  list: () =>
    request<CategoryOut[]>("/api/categories"),
  
  create: (body: CategoryCreate) =>
    request<CategoryOut>("/api/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patch: (id: string, body: CategoryPatch) =>
    request<CategoryOut>(`/api/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  delete: (id: string) =>
    request<void>(`/api/categories/${id}`, {
      method: "DELETE",
    }),
  
  createSubcategory: (categoryId: string, body: SubCategoryCreate) =>
    request<SubCategoryOut>(`/api/categories/${categoryId}/subcategories`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patchSubcategory: (categoryId: string, subId: string, body: SubCategoryCreate) =>
    request<SubCategoryOut>(`/api/categories/${categoryId}/subcategories/${subId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  deleteSubcategory: (categoryId: string, subId: string) =>
    request<void>(`/api/categories/${categoryId}/subcategories/${subId}`, {
      method: "DELETE",
    }),
};

// SLA Rules API
export const slaApi = {
  list: () =>
    request<SLARuleOut[]>("/api/sla-rules"),
  
  create: (body: SLARuleCreate) =>
    request<SLARuleOut>("/api/sla-rules", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  
  patch: (id: string, body: SLARulePatch) =>
    request<SLARuleOut>(`/api/sla-rules/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  delete: (id: string) =>
    request<void>(`/api/sla-rules/${id}`, {
      method: "DELETE",
    }),
};

// Reports API
export const reportsApi = {
  summary: (params?: { startDate?: string; endDate?: string }) =>
    request<ReportSummary>("/api/reports/summary", { params }),
  
  volume: (params?: { startDate?: string; endDate?: string }) =>
    request<VolumeRow[]>("/api/reports/volume", { params }),
  
  byCategory: (params?: { startDate?: string; endDate?: string }) =>
    request<CategoryVolumeRow[]>("/api/reports/by-category", { params }),
  
  resolutionTrend: (params?: { startDate?: string; endDate?: string }) =>
    request<ResolutionTrendRow[]>("/api/reports/resolution-trend", { params }),
  
  agentPerformance: (params?: { startDate?: string; endDate?: string }) =>
    request<AgentPerformanceRow[]>("/api/reports/agent-performance", { params }),
};

// Settings API
export const settingsApi = {
  getGeneral: () =>
    request<GeneralSettingsOut>("/api/settings/general"),
  
  patchGeneral: (body: GeneralSettingsPatch) =>
    request<GeneralSettingsOut>("/api/settings/general", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  
  getNotifications: (userId: string) =>
    request<NotificationPrefsOut>(`/api/settings/notifications/${userId}`),
  
  patchNotifications: (userId: string, body: NotificationPrefsPatch) =>
    request<NotificationPrefsOut>(`/api/settings/notifications/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

export { ApiError };
