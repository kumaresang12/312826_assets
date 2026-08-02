/**
 * API client for AIRE Worklist
 */

import type {
  Activity,
  BreachedTicket,
  Category,
  DashboardSummary,
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeWithStats,
  EmployeeWorkload,
  MonthlyReport,
  NoteCreate,
  Priority,
  PriorityLevel,
  SLAHealth,
  Ticket,
  TicketCreate,
  TicketStatus,
  TicketUpdate,
  TicketWithDetails,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Helper for API calls
async function api<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    ...options,
  });
  
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

// Categories
export async function getCategories(): Promise<Category[]> {
  return api<Category[]>("/api/categories");
}

// Priorities
export async function getPriorities(): Promise<Priority[]> {
  return api<Priority[]>("/api/priorities");
}

// Tickets
export interface TicketFilters {
  status?: TicketStatus;
  priority?: PriorityLevel;
  category_id?: string;
  assignee_id?: string;
  search?: string;
}

export async function getTickets(filters?: TicketFilters): Promise<TicketWithDetails[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.set("status", filters.status);
  if (filters?.priority) params.set("priority", filters.priority);
  if (filters?.category_id) params.set("category_id", filters.category_id);
  if (filters?.assignee_id) params.set("assignee_id", filters.assignee_id);
  if (filters?.search) params.set("search", filters.search);
  
  const query = params.toString();
  return api<TicketWithDetails[]>(`/api/tickets${query ? `?${query}` : ""}`);
}

export async function getTicket(ticketId: string): Promise<TicketWithDetails> {
  return api<TicketWithDetails>(`/api/tickets/${encodeURIComponent(ticketId)}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return api<Ticket>("/api/tickets", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTicket(ticketId: string, data: TicketUpdate): Promise<Ticket> {
  return api<Ticket>(`/api/tickets/${encodeURIComponent(ticketId)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// Ticket activities
export async function getTicketActivity(ticketId: string): Promise<Activity[]> {
  return api<Activity[]>(`/api/tickets/${encodeURIComponent(ticketId)}/activity`);
}

export async function addTicketNote(ticketId: string, data: NoteCreate): Promise<Activity> {
  return api<Activity>(`/api/tickets/${encodeURIComponent(ticketId)}/notes`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Employees
export async function getEmployees(search?: string): Promise<EmployeeWithStats[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  return api<EmployeeWithStats[]>(`/api/employees${query}`);
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  return api<Employee>(`/api/employees/${encodeURIComponent(employeeId)}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return api<Employee>("/api/employees", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(employeeId: string, data: EmployeeUpdate): Promise<Employee> {
  return api<Employee>(`/api/employees/${encodeURIComponent(employeeId)}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function getEmployeeWorkload(employeeId: string): Promise<EmployeeWorkload> {
  return api<EmployeeWorkload>(`/api/employees/${encodeURIComponent(employeeId)}/workload`);
}

// Dashboard
export async function getDashboardSummary(): Promise<DashboardSummary> {
  return api<DashboardSummary>("/api/dashboard/summary");
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return api<SLAHealth>("/api/dashboard/sla-health");
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return api<BreachedTicket[]>("/api/dashboard/breached");
}

// Reports
export async function getMonthlyReport(month?: string): Promise<MonthlyReport> {
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  return api<MonthlyReport>(`/api/reports/monthly${query}`);
}
