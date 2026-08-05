/**
 * API client for AIRE Worklist Application
 */

import type {
  Ticket,
  TicketCreate,
  TicketUpdate,
  TicketWithDetails,
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeWithStats,
  EmployeeStats,
  Category,
  Activity,
  Note,
  NoteCreate,
  AssignTicketInput,
  StatusUpdateInput,
  DashboardSummary,
  SlaHealth,
  EmployeeWorkload,
  TicketsByStatus,
  PriorityDistribution,
  CategoryCount,
  MonthlyReport,
  VolumeTrendPoint,
  EmployeePerformance,
  SlaPriorityCompliance,
  CategoryBreakdown,
  PaginatedTickets,
  PaginatedEmployees,
  TicketFilters,
  EmployeeFilters,
} from './types';

// Base URL derived from Vite's base path configuration
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Helper to build URL with query params
function buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

// Generic fetch wrapper
async function apiFetch<T>(
  path: string,
  options?: RequestInit,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const url = buildUrl(path, params);
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// Health check
export async function healthCheck(): Promise<{ status: string; service: string }> {
  return apiFetch('/api/health');
}

// Ticket endpoints
export async function getTickets(filters?: TicketFilters): Promise<PaginatedTickets> {
  return apiFetch('/api/v1/tickets', undefined, filters as Record<string, string | number | undefined>);
}

export async function getTicket(ticketId: string): Promise<TicketWithDetails> {
  return apiFetch(`/api/v1/tickets/${ticketId}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return apiFetch('/api/v1/tickets', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTicket(ticketId: string, data: TicketUpdate): Promise<Ticket> {
  return apiFetch(`/api/v1/tickets/${ticketId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function updateTicketStatus(ticketId: string, data: StatusUpdateInput): Promise<Ticket> {
  return apiFetch(`/api/v1/tickets/${ticketId}/status`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function assignTicket(ticketId: string, data: AssignTicketInput): Promise<Ticket> {
  return apiFetch(`/api/v1/tickets/${ticketId}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteTicket(ticketId: string): Promise<{ message: string }> {
  return apiFetch(`/api/v1/tickets/${ticketId}`, {
    method: 'DELETE',
  });
}

// Ticket activities & notes
export async function getTicketActivities(ticketId: string): Promise<Activity[]> {
  return apiFetch(`/api/v1/tickets/${ticketId}/activities`);
}

export async function getTicketNotes(ticketId: string): Promise<Note[]> {
  return apiFetch(`/api/v1/tickets/${ticketId}/notes`);
}

export async function createNote(ticketId: string, data: NoteCreate): Promise<Note> {
  return apiFetch(`/api/v1/tickets/${ticketId}/notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Employee endpoints
export async function getEmployees(filters?: EmployeeFilters): Promise<PaginatedEmployees> {
  return apiFetch('/api/v1/employees', undefined, filters as Record<string, string | number | undefined>);
}

export async function getAvailableEmployees(): Promise<EmployeeWithStats[]> {
  return apiFetch('/api/v1/employees/available');
}

export async function getEmployee(employeeId: string): Promise<EmployeeWithStats> {
  return apiFetch(`/api/v1/employees/${employeeId}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return apiFetch('/api/v1/employees', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(employeeId: string, data: EmployeeUpdate): Promise<Employee> {
  return apiFetch(`/api/v1/employees/${employeeId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function getEmployeeStats(employeeId: string): Promise<EmployeeStats> {
  return apiFetch(`/api/v1/employees/${employeeId}/stats`);
}

// Category endpoints
export async function getCategories(): Promise<Category[]> {
  return apiFetch('/api/v1/categories');
}

export async function getCategory(categoryId: string): Promise<Category> {
  return apiFetch(`/api/v1/categories/${categoryId}`);
}

// Dashboard endpoints
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return apiFetch('/api/v1/dashboard/summary');
}

export async function getSlaHealth(): Promise<SlaHealth> {
  return apiFetch('/api/v1/dashboard/sla-health');
}

export async function getTicketsByStatus(): Promise<TicketsByStatus> {
  return apiFetch('/api/v1/dashboard/tickets-by-status');
}

export async function getPriorityDistribution(): Promise<PriorityDistribution> {
  return apiFetch('/api/v1/dashboard/priority-distribution');
}

export async function getCategoryCounts(): Promise<CategoryCount[]> {
  return apiFetch('/api/v1/dashboard/category-counts');
}

export async function getEmployeeWorkloads(): Promise<EmployeeWorkload[]> {
  return apiFetch('/api/v1/dashboard/workload');
}

export async function getBreachedTickets(): Promise<TicketWithDetails[]> {
  return apiFetch('/api/v1/dashboard/breached');
}

// Reports endpoints
export async function getMonthlyReport(period: string): Promise<MonthlyReport> {
  return apiFetch('/api/v1/reports/monthly', undefined, { period });
}

export async function getVolumeTrend(period: string): Promise<VolumeTrendPoint[]> {
  return apiFetch('/api/v1/reports/volume-trend', undefined, { period });
}

export async function getCategoryBreakdown(): Promise<CategoryBreakdown[]> {
  return apiFetch('/api/v1/reports/category-breakdown');
}

export async function getEmployeePerformance(): Promise<EmployeePerformance[]> {
  return apiFetch('/api/v1/reports/employee-performance');
}

export async function getSlaCompliance(): Promise<SlaPriorityCompliance[]> {
  return apiFetch('/api/v1/reports/sla-compliance');
}
