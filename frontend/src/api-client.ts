/**
 * API client for Service Desk Application
 */
import type {
  Category,
  EmployeeWithStats,
  EmployeeCreate,
  EmployeeUpdate,
  Employee,
  TicketWithDetails,
  Ticket,
  TicketCreate,
  TicketUpdate,
  TicketStatus,
  Priority,
  ActivityLog,
  ActivityLogCreate,
  DashboardSummary,
  TicketsByStatus,
  TicketsByPriority,
  CategoryTicketCount,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
  ReportData,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(error || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// Categories
export async function getCategories(): Promise<Category[]> {
  return fetchJson<Category[]>(`${BASE}/api/categories`);
}

// Employees
export interface EmployeeFilters {
  search?: string;
  available_only?: boolean;
}

export async function getEmployees(filters?: EmployeeFilters): Promise<EmployeeWithStats[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.available_only) params.set('available_only', 'true');
  
  const query = params.toString();
  return fetchJson<EmployeeWithStats[]>(`${BASE}/api/employees${query ? `?${query}` : ''}`);
}

export async function getEmployee(id: string): Promise<EmployeeWithStats> {
  return fetchJson<EmployeeWithStats>(`${BASE}/api/employees/${id}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(id: string, data: EmployeeUpdate): Promise<Employee> {
  return fetchJson<Employee>(`${BASE}/api/employees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Tickets
export interface TicketFilters {
  status?: TicketStatus;
  priority?: Priority;
  category_id?: string;
  assignee_id?: string;
  search?: string;
}

export async function getTickets(filters?: TicketFilters): Promise<TicketWithDetails[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.category_id) params.set('category_id', filters.category_id);
  if (filters?.assignee_id) params.set('assignee_id', filters.assignee_id);
  if (filters?.search) params.set('search', filters.search);
  
  const query = params.toString();
  return fetchJson<TicketWithDetails[]>(`${BASE}/api/tickets${query ? `?${query}` : ''}`);
}

export async function getTicket(id: string): Promise<TicketWithDetails> {
  return fetchJson<TicketWithDetails>(`${BASE}/api/tickets/${id}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return fetchJson<Ticket>(`${BASE}/api/tickets`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTicket(id: string, data: TicketUpdate): Promise<Ticket> {
  return fetchJson<Ticket>(`${BASE}/api/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function updateTicketStatus(id: string, status: TicketStatus): Promise<Ticket> {
  return fetchJson<Ticket>(`${BASE}/api/tickets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function assignTicket(id: string, assigneeId: string | null, slaOverride?: string): Promise<Ticket> {
  return fetchJson<Ticket>(`${BASE}/api/tickets/${id}/assignee`, {
    method: 'PATCH',
    body: JSON.stringify({ 
      assignee_id: assigneeId,
      sla_override_date: slaOverride 
    }),
  });
}

export async function getTicketActivity(id: string): Promise<ActivityLog[]> {
  return fetchJson<ActivityLog[]>(`${BASE}/api/tickets/${id}/activity`);
}

export async function addTicketNote(id: string, data: ActivityLogCreate): Promise<ActivityLog> {
  return fetchJson<ActivityLog>(`${BASE}/api/tickets/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Dashboard
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return fetchJson<DashboardSummary>(`${BASE}/api/dashboard/summary`);
}

export async function getTicketsByStatus(): Promise<TicketsByStatus> {
  return fetchJson<TicketsByStatus>(`${BASE}/api/dashboard/tickets-by-status`);
}

export async function getTicketsByPriority(): Promise<TicketsByPriority> {
  return fetchJson<TicketsByPriority>(`${BASE}/api/dashboard/tickets-by-priority`);
}

export async function getTicketsByCategory(): Promise<CategoryTicketCount[]> {
  return fetchJson<CategoryTicketCount[]>(`${BASE}/api/dashboard/tickets-by-category`);
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return fetchJson<EmployeeWorkload[]>(`${BASE}/api/dashboard/workload`);
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return fetchJson<SLAHealth>(`${BASE}/api/dashboard/sla-health`);
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return fetchJson<BreachedTicket[]>(`${BASE}/api/dashboard/breached-tickets`);
}

// Reports
export async function getMonthlyReport(month: string): Promise<ReportData> {
  return fetchJson<ReportData>(`${BASE}/api/reports/monthly?month=${encodeURIComponent(month)}`);
}
