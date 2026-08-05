/**
 * API client for Worklist UI
 */

import type {
  Category,
  Client,
  DashboardData,
  Employee,
  HealthCheck,
  MonthlyReport,
  Project,
  Task,
  TaskUpdate,
  Ticket,
  TicketAssignment,
  TicketStatus,
  TicketPriority,
  TicketUpdate,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Health check
export async function getHealth(): Promise<HealthCheck> {
  const res = await fetch(`${BASE}/api/health`);
  if (!res.ok) throw new Error("Health check failed");
  return res.json();
}

// Tickets
export async function getTickets(params?: {
  status?: TicketStatus;
  priority?: TicketPriority;
  assignee_id?: string;
}): Promise<Ticket[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.append("status", params.status);
  if (params?.priority) searchParams.append("priority", params.priority);
  if (params?.assignee_id) searchParams.append("assignee_id", params.assignee_id);

  const query = searchParams.toString();
  const url = query ? `${BASE}/api/tickets?${query}` : `${BASE}/api/tickets`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch tickets");
  return res.json();
}

export async function getTicket(ticketId: string): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}`);
  if (!res.ok) throw new Error("Failed to fetch ticket");
  return res.json();
}

export async function updateTicket(
  ticketId: string,
  updates: TicketUpdate
): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error("Failed to update ticket");
  return res.json();
}

export async function assignTicket(
  ticketId: string,
  assignment: TicketAssignment
): Promise<Ticket> {
  const res = await fetch(`${BASE}/api/tickets/${ticketId}/assign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(assignment),
  });
  if (!res.ok) throw new Error("Failed to assign ticket");
  return res.json();
}

export async function getBreachedTickets(): Promise<Ticket[]> {
  const res = await fetch(`${BASE}/api/tickets/sla-breached`);
  if (!res.ok) throw new Error("Failed to fetch breached tickets");
  return res.json();
}

// Employees
export async function getEmployees(search?: string): Promise<Employee[]> {
  const url = search
    ? `${BASE}/api/employees?q=${encodeURIComponent(search)}`
    : `${BASE}/api/employees`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch employees");
  return res.json();
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  const res = await fetch(`${BASE}/api/employees/${employeeId}`);
  if (!res.ok) throw new Error("Failed to fetch employee");
  return res.json();
}

export async function getEmployeeWorkload(employeeId: string): Promise<Employee> {
  const res = await fetch(`${BASE}/api/employees/${employeeId}/workload`);
  if (!res.ok) throw new Error("Failed to fetch employee workload");
  return res.json();
}

// Categories
export async function getCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE}/api/categories`);
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

// Dashboard
export async function getDashboardData(): Promise<DashboardData> {
  const res = await fetch(`${BASE}/api/dashboard/metrics`);
  if (!res.ok) throw new Error("Failed to fetch dashboard data");
  return res.json();
}

// Reports
export async function getMonthlyReport(month: string): Promise<MonthlyReport> {
  const res = await fetch(`${BASE}/api/reports/monthly?month=${encodeURIComponent(month)}`);
  if (!res.ok) throw new Error("Failed to fetch report");
  return res.json();
}

export async function exportReport(
  month: string,
  format: "csv" | "pdf"
): Promise<{ status: string; message: string; download_url: string }> {
  const res = await fetch(
    `${BASE}/api/reports/export?month=${encodeURIComponent(month)}&format=${format}`
  );
  if (!res.ok) throw new Error("Failed to export report");
  return res.json();
}

export async function scheduleReport(params: {
  frequency: string;
  recipients: string[];
  format: string;
}): Promise<{ status: string; message: string; schedule_id: string }> {
  const res = await fetch(`${BASE}/api/reports/schedule`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) throw new Error("Failed to schedule report");
  return res.json();
}

// Worklist (Tasks)
export async function getWorklist(params?: {
  userId?: string;
  clientId?: string;
  projectId?: string;
  search?: string;
  page?: number;
  perPage?: number;
}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  searchParams.append("userId", params?.userId || "user-1");
  if (params?.clientId) searchParams.append("clientId", params.clientId);
  if (params?.projectId) searchParams.append("projectId", params.projectId);
  if (params?.search) searchParams.append("search", params.search);
  if (params?.page) searchParams.append("page", params.page.toString());
  if (params?.perPage) searchParams.append("perPage", params.perPage.toString());

  const res = await fetch(`${BASE}/api/worklist?${searchParams.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch worklist");
  return res.json();
}

export async function getTask(taskId: string): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`);
  if (!res.ok) throw new Error("Failed to fetch task");
  return res.json();
}

export async function updateTaskStatus(
  taskId: string,
  updates: TaskUpdate
): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error("Failed to update task status");
  return res.json();
}

// Clients and Projects
export async function getClients(): Promise<Client[]> {
  const res = await fetch(`${BASE}/api/clients`);
  if (!res.ok) throw new Error("Failed to fetch clients");
  return res.json();
}

export async function getProjects(clientId?: string): Promise<Project[]> {
  const url = clientId
    ? `${BASE}/api/projects?clientId=${encodeURIComponent(clientId)}`
    : `${BASE}/api/projects`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch projects");
  return res.json();
}
