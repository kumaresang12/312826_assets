/* API client for ServiceDesk */

import type {
  AssignRequest,
  DashboardData,
  EmployeeWithMetrics,
  Employee,
  InternalNote,
  InternalNoteCreate,
  ActivityLog,
  ReportData,
  Request,
  RequestCreate,
  RequestListResponse,
  RequestUpdate,
  StatusUpdateRequest,
  Status,
  Priority,
  Category,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchJson<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

// Requests API
export async function getRequests(filters?: {
  status?: Status;
  priority?: Priority;
  category?: Category;
  assignee_id?: string;
  search?: string;
}): Promise<RequestListResponse> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.priority) params.set("priority", filters.priority);
  if (filters?.category) params.set("category", filters.category);
  if (filters?.assignee_id) params.set("assignee_id", filters.assignee_id);
  if (filters?.search) params.set("search", filters.search);
  const query = params.toString() ? `?${params}` : "";
  return fetchJson<RequestListResponse>(`${BASE}/api/requests${query}`);
}

export async function getRequest(requestId: string): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}`);
}

export async function createRequest(data: RequestCreate): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate
): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function assignRequest(
  requestId: string,
  data: AssignRequest,
  actorId: string
): Promise<Request> {
  return fetchJson<Request>(
    `${BASE}/api/requests/${requestId}/assign?actor_id=${actorId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
}

export async function updateRequestStatus(
  requestId: string,
  data: StatusUpdateRequest,
  actorId: string
): Promise<Request> {
  return fetchJson<Request>(
    `${BASE}/api/requests/${requestId}/status?actor_id=${actorId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    }
  );
}

export async function getRequestActivity(
  requestId: string
): Promise<ActivityLog[]> {
  return fetchJson<ActivityLog[]>(`${BASE}/api/requests/${requestId}/activity`);
}

export async function addInternalNote(
  requestId: string,
  data: InternalNoteCreate,
  authorId: string
): Promise<InternalNote> {
  return fetchJson<InternalNote>(
    `${BASE}/api/requests/${requestId}/notes?author_id=${authorId}`,
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function getInternalNotes(
  requestId: string
): Promise<InternalNote[]> {
  return fetchJson<InternalNote[]>(`${BASE}/api/requests/${requestId}/notes`);
}

// Employees API
export async function getEmployees(
  search?: string
): Promise<EmployeeWithMetrics[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<EmployeeWithMetrics[]>(`${BASE}/api/employees${query}`);
}

export async function getAvailableEmployees(
  search?: string
): Promise<EmployeeWithMetrics[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJson<EmployeeWithMetrics[]>(
    `${BASE}/api/employees/available${query}`
  );
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees/${employeeId}`);
}

// Dashboard API
export async function getDashboard(): Promise<DashboardData> {
  return fetchJson<DashboardData>(`${BASE}/api/dashboard`);
}

// Reports API
export async function getReports(
  month: number,
  year: number
): Promise<ReportData> {
  return fetchJson<ReportData>(`${BASE}/api/reports?month=${month}&year=${year}`);
}
