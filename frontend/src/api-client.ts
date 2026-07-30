/**
 * API client for the Service Request Tracker application.
 * All fetch functions for communicating with the backend API.
 */

import type {
  AgentPerformance,
  BulkActionResult,
  BulkAssignUpdate,
  BulkPriorityUpdate,
  BulkStatusUpdate,
  Category,
  CategoryCreate,
  CategoryUpdate,
  Comment,
  CommentCreate,
  KPISummary,
  LoginRequest,
  LoginResponse,
  NotificationSettings,
  OrganizationSettings,
  PaginatedResponse,
  RequestFilters,
  RequestsByCategory,
  RequestTrend,
  ServiceRequest,
  ServiceRequestCreate,
  ServiceRequestDetail,
  ServiceRequestUpdate,
  SLARule,
  SLARuleUpdate,
  SubCategory,
  SubCategoryCreate,
  User,
  UserCreate,
  UserInvite,
  UserRole,
  UserStatus,
  UserUpdate,
} from "./types";

// Base URL from Vite environment - matches the backend BASE_PATH
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Helper to build URL with query params
function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

// Helper for fetch with error handling
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Network error" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// =====================
// Authentication
// =====================

export async function login(data: LoginRequest): Promise<LoginResponse> {
  return fetchJson<LoginResponse>(buildUrl("/api/auth/login"), {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function logout(): Promise<void> {
  await fetchJson<{ message: string }>(buildUrl("/api/auth/logout"), {
    method: "POST",
  });
}

// =====================
// Users
// =====================

export async function getUsers(params?: {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}): Promise<User[]> {
  return fetchJson<User[]>(buildUrl("/api/users", params));
}

export async function getUser(userId: string): Promise<User> {
  return fetchJson<User>(buildUrl(`/api/users/${userId}`));
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJson<User>(buildUrl("/api/users"), {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(userId: string, data: UserUpdate): Promise<User> {
  return fetchJson<User>(buildUrl(`/api/users/${userId}`), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(userId: string): Promise<void> {
  await fetchJson<{ message: string }>(buildUrl(`/api/users/${userId}`), {
    method: "DELETE",
  });
}

export async function inviteUser(data: UserInvite): Promise<User> {
  return fetchJson<User>(buildUrl("/api/users/invite"), {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getAgents(): Promise<User[]> {
  return fetchJson<User[]>(buildUrl("/api/agents"));
}

// =====================
// Categories
// =====================

export async function getCategories(includeInactive = false): Promise<Category[]> {
  return fetchJson<Category[]>(
    buildUrl("/api/categories", { include_inactive: includeInactive })
  );
}

export async function getCategory(categoryId: string): Promise<Category> {
  return fetchJson<Category>(buildUrl(`/api/categories/${categoryId}`));
}

export async function createCategory(data: CategoryCreate): Promise<Category> {
  return fetchJson<Category>(buildUrl("/api/categories"), {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCategory(
  categoryId: string,
  data: CategoryUpdate
): Promise<Category> {
  return fetchJson<Category>(buildUrl(`/api/categories/${categoryId}`), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  await fetchJson<{ message: string }>(buildUrl(`/api/categories/${categoryId}`), {
    method: "DELETE",
  });
}

export async function createSubCategory(
  categoryId: string,
  data: SubCategoryCreate
): Promise<SubCategory> {
  return fetchJson<SubCategory>(
    buildUrl(`/api/categories/${categoryId}/sub-categories`),
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function updateSubCategory(
  subId: string,
  data: SubCategoryCreate
): Promise<SubCategory> {
  return fetchJson<SubCategory>(buildUrl(`/api/sub-categories/${subId}`), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteSubCategory(subId: string): Promise<void> {
  await fetchJson<{ message: string }>(buildUrl(`/api/sub-categories/${subId}`), {
    method: "DELETE",
  });
}

// =====================
// SLA Rules
// =====================

export async function getSlaRules(): Promise<SLARule[]> {
  return fetchJson<SLARule[]>(buildUrl("/api/sla-rules"));
}

export async function updateSlaRule(
  ruleId: string,
  data: SLARuleUpdate
): Promise<SLARule> {
  return fetchJson<SLARule>(buildUrl(`/api/sla-rules/${ruleId}`), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// =====================
// Service Requests
// =====================

export async function getRequests(
  filters?: RequestFilters,
  userId?: string,
  userRole?: UserRole
): Promise<PaginatedResponse<ServiceRequest>> {
  const params: Record<string, string | number | boolean | undefined> = {
    user_id: userId,
    user_role: userRole,
    page: filters?.page,
    page_size: filters?.page_size,
    sort_by: filters?.sort_by,
    sort_desc: filters?.sort_desc,
    search: filters?.search,
    category_id: filters?.category_id,
    assignee_id: filters?.assignee_id,
    created_from: filters?.created_from,
    created_to: filters?.created_to,
  };

  if (filters?.status?.length) {
    params.status = filters.status.join(",");
  }
  if (filters?.priority?.length) {
    params.priority = filters.priority.join(",");
  }

  return fetchJson<PaginatedResponse<ServiceRequest>>(
    buildUrl("/api/requests", params)
  );
}

export async function getRequest(
  requestId: string,
  includeInternal = false
): Promise<ServiceRequestDetail> {
  return fetchJson<ServiceRequestDetail>(
    buildUrl(`/api/requests/${requestId}`, { include_internal: includeInternal })
  );
}

export async function createRequest(
  data: ServiceRequestCreate,
  userId: string
): Promise<ServiceRequest> {
  return fetchJson<ServiceRequest>(buildUrl("/api/requests", { user_id: userId }), {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: ServiceRequestUpdate,
  userId: string
): Promise<ServiceRequest> {
  return fetchJson<ServiceRequest>(
    buildUrl(`/api/requests/${requestId}`, { user_id: userId }),
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
}

// =====================
// Bulk Actions
// =====================

export async function bulkUpdateStatus(
  data: BulkStatusUpdate,
  userId: string
): Promise<BulkActionResult> {
  return fetchJson<BulkActionResult>(
    buildUrl("/api/requests/bulk/status", { user_id: userId }),
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function bulkAssign(
  data: BulkAssignUpdate,
  userId: string
): Promise<BulkActionResult> {
  return fetchJson<BulkActionResult>(
    buildUrl("/api/requests/bulk/assign", { user_id: userId }),
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function bulkUpdatePriority(
  data: BulkPriorityUpdate,
  userId: string
): Promise<BulkActionResult> {
  return fetchJson<BulkActionResult>(
    buildUrl("/api/requests/bulk/priority", { user_id: userId }),
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

// =====================
// Comments
// =====================

export async function getComments(
  requestId: string,
  includeInternal = false
): Promise<Comment[]> {
  return fetchJson<Comment[]>(
    buildUrl(`/api/requests/${requestId}/comments`, {
      include_internal: includeInternal,
    })
  );
}

export async function createComment(
  requestId: string,
  data: CommentCreate,
  userId: string
): Promise<Comment> {
  return fetchJson<Comment>(
    buildUrl(`/api/requests/${requestId}/comments`, { user_id: userId }),
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

// =====================
// Dashboard & Reports
// =====================

export async function getDashboardMetrics(
  userId?: string,
  userRole?: UserRole
): Promise<KPISummary> {
  return fetchJson<KPISummary>(
    buildUrl("/api/dashboard/metrics", { user_id: userId, user_role: userRole })
  );
}

export async function getStatusDistribution(
  userId?: string,
  userRole?: UserRole
): Promise<Record<string, number>> {
  return fetchJson<Record<string, number>>(
    buildUrl("/api/dashboard/status-distribution", {
      user_id: userId,
      user_role: userRole,
    })
  );
}

export async function getRecentRequests(
  userId?: string,
  userRole?: UserRole,
  limit = 10
): Promise<ServiceRequest[]> {
  return fetchJson<ServiceRequest[]>(
    buildUrl("/api/dashboard/recent-requests", {
      user_id: userId,
      user_role: userRole,
      limit,
    })
  );
}

export interface ReportDataResponse {
  kpi_summary: KPISummary;
  agent_performance: AgentPerformance[];
  requests_by_category: RequestsByCategory[];
  request_trends: RequestTrend[];
}

export async function getReportData(
  startDate: string,
  endDate: string
): Promise<ReportDataResponse> {
  return fetchJson<ReportDataResponse>(
    buildUrl("/api/reports", { start_date: startDate, end_date: endDate })
  );
}

// =====================
// Settings
// =====================

export async function getOrganizationSettings(): Promise<OrganizationSettings> {
  return fetchJson<OrganizationSettings>(buildUrl("/api/settings/organization"));
}

export async function updateOrganizationSettings(
  data: Partial<OrganizationSettings>
): Promise<OrganizationSettings> {
  return fetchJson<OrganizationSettings>(buildUrl("/api/settings/organization"), {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function getNotificationSettings(
  userId: string
): Promise<NotificationSettings> {
  return fetchJson<NotificationSettings>(
    buildUrl(`/api/settings/notifications/${userId}`)
  );
}

export async function updateNotificationSettings(
  userId: string,
  data: NotificationSettings
): Promise<NotificationSettings> {
  return fetchJson<NotificationSettings>(
    buildUrl(`/api/settings/notifications/${userId}`),
    {
      method: "PUT",
      body: JSON.stringify(data),
    }
  );
}
