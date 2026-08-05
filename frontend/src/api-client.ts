/**
 * API client for AIRE Worklist Dashboard
 */

import type {
  Category,
  Priority,
  User,
  Ticket,
  TicketCreate,
  TicketUpdate,
  TicketAssign,
  TicketStatus,
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeeStats,
  Activity,
  Attachment,
  DashboardMetrics,
  TicketsByStatus,
  TicketsByPriority,
  TopCategory,
  EmployeeWorkload,
  SLAHealth,
  BreachedTicket,
  MonthlyReport,
  TicketVolume,
  TicketsByCategory,
  EmployeePerformance,
  SLACompliance,
  StatusOption,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  return response.json();
}

// Categories
export async function getCategories(): Promise<Category[]> {
  return fetchJson<Category[]>("/api/categories");
}

export async function getCategory(id: string): Promise<Category> {
  return fetchJson<Category>(`/api/categories/${id}`);
}

// Priorities
export async function getPriorities(): Promise<Priority[]> {
  return fetchJson<Priority[]>("/api/priorities");
}

export async function getPriority(id: string): Promise<Priority> {
  return fetchJson<Priority>(`/api/priorities/${id}`);
}

// Users
export async function getUsers(): Promise<User[]> {
  return fetchJson<User[]>("/api/users");
}

export async function getUser(id: string): Promise<User> {
  return fetchJson<User>(`/api/users/${id}`);
}

// Tickets
export interface TicketFilters {
  status?: TicketStatus;
  priority_id?: string;
  category_id?: string;
  assignee_id?: string;
  search?: string;
}

export async function getTickets(filters?: TicketFilters): Promise<Ticket[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.priority_id) params.append("priority_id", filters.priority_id);
  if (filters?.category_id) params.append("category_id", filters.category_id);
  if (filters?.assignee_id) params.append("assignee_id", filters.assignee_id);
  if (filters?.search) params.append("search", filters.search);
  
  const query = params.toString();
  return fetchJson<Ticket[]>(`/api/tickets${query ? `?${query}` : ""}`);
}

export async function getTicket(id: string): Promise<Ticket> {
  return fetchJson<Ticket>(`/api/tickets/${id}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return fetchJson<Ticket>("/api/tickets", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTicket(
  id: string,
  data: TicketUpdate,
  actorId?: string,
  actorName?: string
): Promise<Ticket> {
  const params = new URLSearchParams();
  if (actorId) params.append("actor_id", actorId);
  if (actorName) params.append("actor_name", actorName);
  const query = params.toString();
  
  return fetchJson<Ticket>(`/api/tickets/${id}${query ? `?${query}` : ""}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteTicket(id: string): Promise<void> {
  await fetchJson(`/api/tickets/${id}`, { method: "DELETE" });
}

export async function assignTicket(
  ticketId: string,
  data: TicketAssign,
  actorId: string,
  actorName: string
): Promise<Ticket> {
  const params = new URLSearchParams({ actor_id: actorId, actor_name: actorName });
  return fetchJson<Ticket>(`/api/tickets/${ticketId}/assign?${params}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function addInternalNote(
  ticketId: string,
  content: string,
  actorId: string,
  actorName: string
): Promise<Activity> {
  const params = new URLSearchParams({ actor_id: actorId, actor_name: actorName });
  return fetchJson<Activity>(`/api/tickets/${ticketId}/notes?${params}`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export async function getTicketActivity(ticketId: string): Promise<Activity[]> {
  return fetchJson<Activity[]>(`/api/tickets/${ticketId}/activity`);
}

export async function getTicketAttachments(ticketId: string): Promise<Attachment[]> {
  return fetchJson<Attachment[]>(`/api/tickets/${ticketId}/attachments`);
}

// Employees
export async function getEmployees(search?: string, status?: string): Promise<Employee[]> {
  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (status) params.append("status", status);
  const query = params.toString();
  return fetchJson<Employee[]>(`/api/employees${query ? `?${query}` : ""}`);
}

export async function getAvailableEmployees(): Promise<Employee[]> {
  return fetchJson<Employee[]>("/api/employees/available");
}

export async function getEmployee(id: string): Promise<Employee> {
  return fetchJson<Employee>(`/api/employees/${id}`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return fetchJson<Employee>("/api/employees", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(id: string, data: EmployeeUpdate): Promise<Employee> {
  return fetchJson<Employee>(`/api/employees/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function getEmployeeWorkloadStats(id: string): Promise<EmployeeStats> {
  return fetchJson<EmployeeStats>(`/api/employees/${id}/workload`);
}

// Dashboard
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  return fetchJson<DashboardMetrics>("/api/dashboard/metrics");
}

export async function getTicketsByStatus(): Promise<TicketsByStatus[]> {
  return fetchJson<TicketsByStatus[]>("/api/dashboard/tickets-by-status");
}

export async function getTicketsByPriority(): Promise<TicketsByPriority[]> {
  return fetchJson<TicketsByPriority[]>("/api/dashboard/tickets-by-priority");
}

export async function getTopCategories(limit: number = 5): Promise<TopCategory[]> {
  return fetchJson<TopCategory[]>(`/api/dashboard/top-categories?limit=${limit}`);
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return fetchJson<EmployeeWorkload[]>("/api/dashboard/workload");
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return fetchJson<SLAHealth>("/api/dashboard/sla-health");
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return fetchJson<BreachedTicket[]>("/api/dashboard/breached");
}

// Reports
export async function getMonthlyReport(year: number, month: number): Promise<MonthlyReport> {
  return fetchJson<MonthlyReport>(`/api/reports/monthly?year=${year}&month=${month}`);
}

export async function getTicketVolume(year: number, month: number): Promise<TicketVolume[]> {
  return fetchJson<TicketVolume[]>(`/api/reports/ticket-volume?year=${year}&month=${month}`);
}

export async function getTicketsByCategoryReport(): Promise<TicketsByCategory[]> {
  return fetchJson<TicketsByCategory[]>("/api/reports/tickets-by-category");
}

export async function getEmployeePerformance(
  year: number,
  month: number
): Promise<EmployeePerformance[]> {
  return fetchJson<EmployeePerformance[]>(
    `/api/reports/employee-performance?year=${year}&month=${month}`
  );
}

export async function getSLACompliance(): Promise<SLACompliance[]> {
  return fetchJson<SLACompliance[]>("/api/reports/sla-compliance");
}

export async function exportReport(
  reportType: string,
  year: number,
  month: number
): Promise<{ status: string; download_url: string }> {
  const params = new URLSearchParams({
    report_type: reportType,
    year: year.toString(),
    month: month.toString(),
  });
  return fetchJson(`/api/reports/export?${params}`, { method: "POST" });
}

// Statuses
export async function getStatuses(): Promise<StatusOption[]> {
  return fetchJson<StatusOption[]>("/api/statuses");
}
