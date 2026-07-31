/**
 * API client for AIRE Worklist
 */

import type {
  Category,
  Priority,
  Status,
  Request,
  RequestCreate,
  RequestUpdate,
  RequestListResponse,
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeListResponse,
  DashboardMetrics,
  TicketsByStatus,
  SlaHealth,
  EmployeeWorkload,
  BreachedTicket,
  PriorityCount,
  CategoryCount,
  MonthlyReport,
  WorklistClient,
  RequestStatus,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
}

// === Reference Data ===

export async function getCategories(): Promise<Category[]> {
  return fetchJson<Category[]>(`${BASE}/api/categories`);
}

export async function getPriorities(): Promise<Priority[]> {
  return fetchJson<Priority[]>(`${BASE}/api/priorities`);
}

export async function getStatuses(): Promise<Status[]> {
  return fetchJson<Status[]>(`${BASE}/api/statuses`);
}

// === Requests ===

export interface RequestFilters {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  category?: string;
  assignee?: string;
  search?: string;
}

export async function getRequests(filters?: RequestFilters): Promise<RequestListResponse> {
  const params = new URLSearchParams();
  if (filters?.page) params.set('page', String(filters.page));
  if (filters?.limit) params.set('limit', String(filters.limit));
  if (filters?.status) params.set('status', filters.status);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.assignee) params.set('assignee', filters.assignee);
  if (filters?.search) params.set('search', filters.search);
  
  const query = params.toString();
  return fetchJson<RequestListResponse>(`${BASE}/api/requests${query ? `?${query}` : ''}`);
}

export async function getRequest(requestId: string): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}`);
}

export async function createRequest(data: RequestCreate): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(requestId: string, data: RequestUpdate): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function updateRequestStatus(requestId: string, status: RequestStatus): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function assignRequest(requestId: string, employeeId: string): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}/assign`, {
    method: 'PATCH',
    body: JSON.stringify({ employee_id: employeeId }),
  });
}

export async function addNote(requestId: string, content: string): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function overrideSla(requestId: string, newDeadline: string): Promise<Request> {
  return fetchJson<Request>(`${BASE}/api/requests/${requestId}/sla`, {
    method: 'PATCH',
    body: JSON.stringify({ new_deadline: newDeadline }),
  });
}

// === Employees ===

export async function getEmployees(search?: string): Promise<EmployeeListResponse> {
  const params = search ? `?search=${encodeURIComponent(search)}` : '';
  return fetchJson<EmployeeListResponse>(`${BASE}/api/employees${params}`);
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees/${employeeId}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(employeeId: string, data: EmployeeUpdate): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees/${employeeId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// === Dashboard ===

export async function getDashboardSummary(): Promise<DashboardMetrics> {
  return fetchJson<DashboardMetrics>(`${BASE}/api/dashboard/summary`);
}

export async function getTicketsByStatus(): Promise<TicketsByStatus[]> {
  return fetchJson<TicketsByStatus[]>(`${BASE}/api/dashboard/tickets-by-status`);
}

export async function getSlaHealth(): Promise<SlaHealth> {
  return fetchJson<SlaHealth>(`${BASE}/api/dashboard/sla-health`);
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return fetchJson<EmployeeWorkload[]>(`${BASE}/api/dashboard/workload`);
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return fetchJson<BreachedTicket[]>(`${BASE}/api/dashboard/breached`);
}

export async function getTicketsByPriority(): Promise<PriorityCount[]> {
  return fetchJson<PriorityCount[]>(`${BASE}/api/dashboard/tickets-by-priority`);
}

export async function getTopCategories(): Promise<CategoryCount[]> {
  return fetchJson<CategoryCount[]>(`${BASE}/api/dashboard/top-categories`);
}

// === Reports ===

export async function getMonthlyReport(period?: string): Promise<MonthlyReport> {
  const params = period ? `?period=${encodeURIComponent(period)}` : '';
  return fetchJson<MonthlyReport>(`${BASE}/api/reports/monthly${params}`);
}

export async function exportReport(period?: string): Promise<{ status: string; message: string; download_url: string }> {
  return fetchJson(`${BASE}/api/reports/export`, {
    method: 'POST',
    body: JSON.stringify({ period: period || 'Jul 2026' }),
  });
}

export async function scheduleReport(frequency: string, email: string): Promise<{ status: string; message: string }> {
  return fetchJson(`${BASE}/api/reports/schedule`, {
    method: 'POST',
    body: JSON.stringify({ frequency, email }),
  });
}

// === Worklist ===

export async function getMyTasks(search?: string): Promise<WorklistClient[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : '';
  return fetchJson<WorklistClient[]>(`${BASE}/api/worklist/my-tasks${params}`);
}

export async function completeTask(taskId: string): Promise<{ id: string; status: string }> {
  return fetchJson(`${BASE}/api/worklist/tasks/${taskId}/complete`, {
    method: 'PATCH',
  });
}
