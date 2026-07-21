/* API client for Service Desk Application */

import type {
  Activity,
  BreachedTicket,
  CategoryCount,
  CategoryDistribution,
  DailyVolume,
  DashboardSummary,
  Employee,
  EmployeeBrief,
  EmployeeCreate,
  EmployeeListResponse,
  EmployeePerformance,
  EmployeeUpdate,
  EmployeeWorkload,
  InternalNote,
  InternalNoteCreate,
  MonthlySummary,
  PriorityDistribution,
  SLACompliance,
  SLAConfig,
  SLAHealth,
  StatusDistribution,
  TeamStats,
  Ticket,
  TicketAssign,
  TicketCategory,
  TicketCreate,
  TicketListResponse,
  TicketPriority,
  TicketStatus,
  TicketSummary,
  TicketUpdate,
  User,
  WeeklyResolution,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// ========================
// Users
// ========================

export async function getUsers(): Promise<User[]> {
  const res = await fetch(`${BASE}/api/users`);
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}

// ========================
// SLA Config
// ========================

export async function getSLAConfig(priority: TicketPriority): Promise<SLAConfig> {
  const res = await fetch(`${BASE}/api/sla-config/${priority}`);
  if (!res.ok) throw new Error('Failed to fetch SLA config');
  return res.json();
}

// ========================
// Tickets
// ========================

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assignee_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export async function getTickets(filters?: TicketFilters): Promise<TicketListResponse> {
  const params = new URLSearchParams();
  if (filters) {
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.category) params.append('category', filters.category);
    if (filters.assignee_id) params.append('assignee_id', filters.assignee_id);
    if (filters.search) params.append('search', filters.search);
    if (filters.page) params.append('page', String(filters.page));
    if (filters.page_size) params.append('page_size', String(filters.page_size));
  }
  const url = `${BASE}/api/tickets${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch tickets');
  return res.json();
}

export async function getTicketSummary(): Promise<TicketSummary> {
  const res = await fetch(`${BASE}/api/tickets/summary`);
  if (!res.ok) throw new Error('Failed to fetch ticket summary');
  return res.json();
}

export async function getTicket(ticketId: string): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}`);
  if (!res.ok) throw new Error('Failed to fetch ticket');
  return res.json();
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create ticket');
  return res.json();
}

export async function updateTicket(ticketId: string, data: TicketUpdate): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update ticket');
  return res.json();
}

export async function assignTicket(ticketId: string, data: TicketAssign): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to assign ticket');
  return res.json();
}

export async function getTicketActivity(ticketId: string): Promise<Activity[]> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}/activity`);
  if (!res.ok) throw new Error('Failed to fetch ticket activity');
  return res.json();
}

export async function addTicketNote(ticketId: string, data: InternalNoteCreate): Promise<InternalNote> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to add note');
  return res.json();
}

export async function getTicketNotes(ticketId: string): Promise<InternalNote[]> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}/notes`);
  if (!res.ok) throw new Error('Failed to fetch ticket notes');
  return res.json();
}

// ========================
// Employees
// ========================

export async function getEmployees(search?: string): Promise<EmployeeListResponse> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  const url = `${BASE}/api/employees${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch employees');
  return res.json();
}

export async function getEmployeesBrief(search?: string): Promise<EmployeeBrief[]> {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  const url = `${BASE}/api/employees/brief${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch employees');
  return res.json();
}

export async function getTeamStats(): Promise<TeamStats> {
  const res = await fetch(`${BASE}/api/employees/stats`);
  if (!res.ok) throw new Error('Failed to fetch team stats');
  return res.json();
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  const res = await fetch(`${BASE}/api/employees/${employeeId}`);
  if (!res.ok) throw new Error('Failed to fetch employee');
  return res.json();
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  const res = await fetch(`${BASE}/api/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to create employee');
  return res.json();
}

export async function updateEmployee(employeeId: string, data: EmployeeUpdate): Promise<Employee> {
  const res = await fetch(`${BASE}/api/employees/${employeeId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update employee');
  return res.json();
}

// ========================
// Dashboard
// ========================

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const res = await fetch(`${BASE}/api/dashboard/summary`);
  if (!res.ok) throw new Error('Failed to fetch dashboard summary');
  return res.json();
}

export async function getTicketsByStatus(): Promise<StatusDistribution[]> {
  const res = await fetch(`${BASE}/api/dashboard/tickets-by-status`);
  if (!res.ok) throw new Error('Failed to fetch status distribution');
  return res.json();
}

export async function getTicketsByPriority(): Promise<PriorityDistribution[]> {
  const res = await fetch(`${BASE}/api/dashboard/tickets-by-priority`);
  if (!res.ok) throw new Error('Failed to fetch priority distribution');
  return res.json();
}

export async function getTopCategories(): Promise<CategoryCount[]> {
  const res = await fetch(`${BASE}/api/dashboard/top-categories`);
  if (!res.ok) throw new Error('Failed to fetch top categories');
  return res.json();
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  const res = await fetch(`${BASE}/api/dashboard/workload`);
  if (!res.ok) throw new Error('Failed to fetch employee workload');
  return res.json();
}

export async function getSLAHealth(): Promise<SLAHealth> {
  const res = await fetch(`${BASE}/api/dashboard/sla-health`);
  if (!res.ok) throw new Error('Failed to fetch SLA health');
  return res.json();
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  const res = await fetch(`${BASE}/api/dashboard/breached`);
  if (!res.ok) throw new Error('Failed to fetch breached tickets');
  return res.json();
}

// ========================
// Reports
// ========================

export async function getMonthlySummary(period?: string): Promise<MonthlySummary> {
  const params = new URLSearchParams();
  if (period) params.append('period', period);
  const url = `${BASE}/api/reports/monthly${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch monthly summary');
  return res.json();
}

export async function getDailyVolume(period?: string): Promise<DailyVolume[]> {
  const params = new URLSearchParams();
  if (period) params.append('period', period);
  const url = `${BASE}/api/reports/volume${params.toString() ? '?' + params.toString() : ''}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch daily volume');
  return res.json();
}

export async function getCategoryDistribution(): Promise<CategoryDistribution[]> {
  const res = await fetch(`${BASE}/api/reports/categories`);
  if (!res.ok) throw new Error('Failed to fetch category distribution');
  return res.json();
}

export async function getEmployeePerformance(): Promise<EmployeePerformance[]> {
  const res = await fetch(`${BASE}/api/reports/performance`);
  if (!res.ok) throw new Error('Failed to fetch employee performance');
  return res.json();
}

export async function getWeeklyResolution(): Promise<WeeklyResolution[]> {
  const res = await fetch(`${BASE}/api/reports/resolution-trend`);
  if (!res.ok) throw new Error('Failed to fetch weekly resolution');
  return res.json();
}

export async function getSLACompliance(): Promise<SLACompliance[]> {
  const res = await fetch(`${BASE}/api/reports/sla-compliance`);
  if (!res.ok) throw new Error('Failed to fetch SLA compliance');
  return res.json();
}
