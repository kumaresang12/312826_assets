/**
 * API client for ServiceDesk backend
 */

import type {
  DashboardData,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeWithMetrics,
  InternalNote,
  InternalNoteCreate,
  ReportData,
  Request,
  RequestAssign,
  RequestCreate,
  RequestFilters,
  RequestStatusUpdate,
  RequestUpdate,
  RequestWithActivity,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `API error: ${response.status}`);
  }

  return response.json();
}

// Health check
export async function getHealth(): Promise<{ status: string; service: string }> {
  return apiFetch('/api/health');
}

// Requests API
export async function getRequests(filters?: RequestFilters): Promise<Request[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.assignee_id) params.set('assignee_id', filters.assignee_id);
  if (filters?.search) params.set('search', filters.search);

  const query = params.toString();
  return apiFetch(`/api/requests${query ? `?${query}` : ''}`);
}

export async function getRequest(requestId: string): Promise<RequestWithActivity> {
  return apiFetch(`/api/requests/${requestId}`);
}

export async function createRequest(data: RequestCreate): Promise<Request> {
  return apiFetch('/api/requests', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate
): Promise<Request> {
  return apiFetch(`/api/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function assignRequest(
  requestId: string,
  data: RequestAssign
): Promise<Request> {
  return apiFetch(`/api/requests/${requestId}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function updateRequestStatus(
  requestId: string,
  data: RequestStatusUpdate
): Promise<Request> {
  return apiFetch(`/api/requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function addInternalNote(
  requestId: string,
  data: InternalNoteCreate
): Promise<InternalNote> {
  return apiFetch(`/api/requests/${requestId}/notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Employees API
export async function getEmployees(search?: string): Promise<EmployeeWithMetrics[]> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  const query = params.toString();
  return apiFetch(`/api/employees${query ? `?${query}` : ''}`);
}

export async function getAvailableEmployees(
  search?: string
): Promise<EmployeeWithMetrics[]> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  const query = params.toString();
  return apiFetch(`/api/employees/available${query ? `?${query}` : ''}`);
}

export async function getEmployee(employeeId: string): Promise<EmployeeWithMetrics> {
  return apiFetch(`/api/employees/${employeeId}`);
}

export async function createEmployee(
  data: EmployeeCreate
): Promise<EmployeeWithMetrics> {
  return apiFetch('/api/employees', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(
  employeeId: string,
  data: EmployeeUpdate
): Promise<EmployeeWithMetrics> {
  return apiFetch(`/api/employees/${employeeId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Dashboard API
export async function getDashboard(): Promise<DashboardData> {
  return apiFetch('/api/dashboard');
}

// Reports API
export async function getReports(month: number, year: number): Promise<ReportData> {
  return apiFetch(`/api/reports?month=${month}&year=${year}`);
}
