/**
 * API client for Service Desk application
 */
import type {
  Ticket, TicketCreate, TicketUpdate, TicketWithDetails, RequestsListResponse,
  TicketStatus, TicketPriority, TicketCategory,
  Employee, EmployeeCreate, EmployeeWithStats, EmployeeListResponse, EmployeeAvailability,
  Activity, Note, NoteCreate,
  DashboardSummary, TicketsByPriority, CategoryCount, EmployeeWorkload, SLAHealth, BreachedTicket,
  MonthlyReport, DailyTicketVolume, CategoryBreakdown, EmployeePerformance, SLAComplianceByPriority, WeeklyResolutionTime
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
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

// --- Tickets API ---
export async function getTickets(filters?: {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assignee_id?: string;
  search?: string;
}): Promise<RequestsListResponse> {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.priority) params.set('priority', filters.priority);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.assignee_id) params.set('assignee_id', filters.assignee_id);
  if (filters?.search) params.set('search', filters.search);
  
  const query = params.toString() ? `?${params.toString()}` : '';
  return request<RequestsListResponse>(`/api/tickets${query}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return request<Ticket>('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getTicket(ticketId: string): Promise<TicketWithDetails> {
  return request<TicketWithDetails>(`/api/tickets/${ticketId}`);
}

export async function updateTicket(ticketId: string, data: TicketUpdate): Promise<Ticket> {
  return request<Ticket>(`/api/tickets/${ticketId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function updateTicketStatus(ticketId: string, status: TicketStatus): Promise<Ticket> {
  return request<Ticket>(`/api/tickets/${ticketId}/status?status=${encodeURIComponent(status)}`, {
    method: 'PATCH',
  });
}

export async function assignTicket(ticketId: string, employeeId: string): Promise<Ticket> {
  return request<Ticket>(`/api/tickets/${ticketId}/assign?employee_id=${encodeURIComponent(employeeId)}`, {
    method: 'PATCH',
  });
}

export async function addTicketNote(ticketId: string, data: NoteCreate): Promise<Note> {
  return request<Note>(`/api/tickets/${ticketId}/notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getTicketActivity(ticketId: string): Promise<Activity[]> {
  return request<Activity[]>(`/api/tickets/${ticketId}/activity`);
}

// --- Employees API ---
export async function getEmployees(search?: string): Promise<EmployeeListResponse> {
  const query = search ? `?search=${encodeURIComponent(search)}` : '';
  return request<EmployeeListResponse>(`/api/employees${query}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return request<Employee>('/api/employees', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getEmployee(employeeId: string): Promise<EmployeeWithStats> {
  return request<EmployeeWithStats>(`/api/employees/${employeeId}`);
}

export async function updateEmployee(employeeId: string, data: Partial<Employee>): Promise<Employee> {
  return request<Employee>(`/api/employees/${employeeId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function updateEmployeeStatus(employeeId: string, status: EmployeeAvailability): Promise<Employee> {
  return request<Employee>(`/api/employees/${employeeId}/status?status=${encodeURIComponent(status)}`, {
    method: 'PATCH',
  });
}

export async function getAvailableEmployees(): Promise<EmployeeWithStats[]> {
  return request<EmployeeWithStats[]>('/api/employees/available');
}

// --- Dashboard API ---
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return request<DashboardSummary>('/api/dashboard/summary');
}

export async function getTicketsByStatus(): Promise<{ open: Ticket[]; in_progress: Ticket[]; resolved: Ticket[] }> {
  return request('/api/dashboard/tickets-by-status');
}

export async function getTicketsByPriority(): Promise<TicketsByPriority> {
  return request<TicketsByPriority>('/api/dashboard/tickets-by-priority');
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return request<EmployeeWorkload[]>('/api/dashboard/workload');
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return request<SLAHealth>('/api/dashboard/sla-health');
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return request<BreachedTicket[]>('/api/dashboard/breached-tickets');
}

export async function getCategoryStats(): Promise<CategoryCount[]> {
  return request<CategoryCount[]>('/api/dashboard/categories');
}

// --- Reports API ---
export async function getMonthlyReport(month: number, year: number): Promise<MonthlyReport> {
  return request<MonthlyReport>(`/api/reports/monthly?month=${month}&year=${year}`);
}

export async function getTicketVolume(month: number, year: number): Promise<DailyTicketVolume[]> {
  return request<DailyTicketVolume[]>(`/api/reports/ticket-volume?month=${month}&year=${year}`);
}

export async function getCategoryBreakdown(): Promise<CategoryBreakdown[]> {
  return request<CategoryBreakdown[]>('/api/reports/category-breakdown');
}

export async function getEmployeePerformance(): Promise<EmployeePerformance[]> {
  return request<EmployeePerformance[]>('/api/reports/employee-performance');
}

export async function getSLACompliance(): Promise<SLAComplianceByPriority[]> {
  return request<SLAComplianceByPriority[]>('/api/reports/sla-compliance');
}

export async function getResolutionTimeTrend(): Promise<WeeklyResolutionTime[]> {
  return request<WeeklyResolutionTime[]>('/api/reports/resolution-time');
}
