import type {
  Project,
  ProjectCreate,
  ProjectUpdate,
  ProjectsSummary,
  User,
  UserCreate,
  UserUpdate,
  UsersSummary,
  Client,
  Step,
  Task,
  TaskCreate,
  TaskUpdate,
  TaskStatus,
  Employee,
  EmployeeCreate,
  EmployeeUpdate,
  EmployeesSummary,
  Ticket,
  TicketCreate,
  TicketUpdate,
  TicketStatus,
  TicketPriority,
  DashboardMetrics,
  TicketsByStatus,
  TicketsByPriority,
  TopCategory,
  SLAHealth,
  BreachedTicket,
  EmployeeWorkload,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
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

// =============================================================================
// Projects API
// =============================================================================

export async function getProjects(search?: string): Promise<Project[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJSON<Project[]>(`/api/projects${params}`);
}

export async function getProject(id: string): Promise<Project> {
  return fetchJSON<Project>(`/api/projects/${id}`);
}

export async function getProjectsSummary(): Promise<ProjectsSummary> {
  return fetchJSON<ProjectsSummary>(`/api/projects/summary`);
}

export async function createProject(data: ProjectCreate): Promise<Project> {
  return fetchJSON<Project>(`/api/projects`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateProject(
  id: string,
  data: ProjectUpdate
): Promise<Project> {
  return fetchJSON<Project>(`/api/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: string): Promise<void> {
  await fetchJSON<{ status: string }>(`/api/projects/${id}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Users API
// =============================================================================

export async function getUsers(search?: string): Promise<User[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJSON<User[]>(`/api/users${params}`);
}

export async function getUser(id: string): Promise<User> {
  return fetchJSON<User>(`/api/users/${id}`);
}

export async function getUsersSummary(): Promise<UsersSummary> {
  return fetchJSON<UsersSummary>(`/api/users/summary`);
}

export async function createUser(data: UserCreate): Promise<User> {
  return fetchJSON<User>(`/api/users`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateUser(id: string, data: UserUpdate): Promise<User> {
  return fetchJSON<User>(`/api/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await fetchJSON<{ status: string }>(`/api/users/${id}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Clients API
// =============================================================================

export async function getClients(): Promise<Client[]> {
  return fetchJSON<Client[]>(`/api/clients`);
}

export async function getClient(id: string): Promise<Client> {
  return fetchJSON<Client>(`/api/clients/${id}`);
}

// =============================================================================
// Steps API
// =============================================================================

export async function getSteps(projectId?: string): Promise<Step[]> {
  const params = projectId ? `?project_id=${projectId}` : "";
  return fetchJSON<Step[]>(`/api/steps${params}`);
}

// =============================================================================
// Tasks API
// =============================================================================

export interface TaskFilters {
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  search?: string;
}

export async function getTasks(filters?: TaskFilters): Promise<Task[]> {
  const params = new URLSearchParams();
  if (filters?.project_id) params.append("project_id", filters.project_id);
  if (filters?.assignee_id) params.append("assignee_id", filters.assignee_id);
  if (filters?.status) params.append("status", filters.status);
  if (filters?.search) params.append("search", filters.search);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchJSON<Task[]>(`/api/tasks${query}`);
}

export async function getTask(id: string): Promise<Task> {
  return fetchJSON<Task>(`/api/tasks/${id}`);
}

export async function createTask(data: TaskCreate): Promise<Task> {
  return fetchJSON<Task>(`/api/tasks`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  return fetchJSON<Task>(`/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteTask(id: string): Promise<void> {
  await fetchJSON<{ status: string }>(`/api/tasks/${id}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Employees API
// =============================================================================

export async function getEmployees(search?: string): Promise<Employee[]> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return fetchJSON<Employee[]>(`/api/employees${params}`);
}

export async function getEmployee(id: string): Promise<Employee> {
  return fetchJSON<Employee>(`/api/employees/${id}`);
}

export async function getEmployeesSummary(): Promise<EmployeesSummary> {
  return fetchJSON<EmployeesSummary>(`/api/employees/summary`);
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  return fetchJSON<Employee>(`/api/employees`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateEmployee(
  id: string,
  data: EmployeeUpdate
): Promise<Employee> {
  return fetchJSON<Employee>(`/api/employees/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteEmployee(id: string): Promise<void> {
  await fetchJSON<{ status: string }>(`/api/employees/${id}`, {
    method: "DELETE",
  });
}

// =============================================================================
// Tickets API
// =============================================================================

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  assignee_id?: string;
  search?: string;
}

export async function getTickets(filters?: TicketFilters): Promise<Ticket[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append("status", filters.status);
  if (filters?.priority) params.append("priority", filters.priority);
  if (filters?.assignee_id) params.append("assignee_id", filters.assignee_id);
  if (filters?.search) params.append("search", filters.search);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchJSON<Ticket[]>(`/api/tickets${query}`);
}

export async function getTicket(id: string): Promise<Ticket> {
  return fetchJSON<Ticket>(`/api/tickets/${id}`);
}

export async function createTicket(data: TicketCreate): Promise<Ticket> {
  return fetchJSON<Ticket>(`/api/tickets`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTicket(
  id: string,
  data: TicketUpdate
): Promise<Ticket> {
  return fetchJSON<Ticket>(`/api/tickets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function assignTicket(
  ticketId: string,
  employeeId: string
): Promise<void> {
  await fetchJSON<{ status: string }>(
    `/api/tickets/${ticketId}/assign?employee_id=${employeeId}`,
    { method: "POST" }
  );
}

// =============================================================================
// Dashboard API
// =============================================================================

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  return fetchJSON<DashboardMetrics>(`/api/dashboard/metrics`);
}

export async function getTicketsByStatus(): Promise<TicketsByStatus> {
  return fetchJSON<TicketsByStatus>(`/api/dashboard/tickets-by-status`);
}

export async function getTicketsByPriority(): Promise<TicketsByPriority> {
  return fetchJSON<TicketsByPriority>(`/api/dashboard/tickets-by-priority`);
}

export async function getTopCategories(): Promise<TopCategory[]> {
  return fetchJSON<TopCategory[]>(`/api/dashboard/top-categories`);
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return fetchJSON<EmployeeWorkload[]>(`/api/dashboard/employee-workload`);
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return fetchJSON<SLAHealth>(`/api/dashboard/sla-health`);
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  return fetchJSON<BreachedTicket[]>(`/api/dashboard/breached-tickets`);
}

// =============================================================================
// Worklist API
// =============================================================================

export async function getWorklist(
  assigneeId?: string,
  search?: string
): Promise<WorklistResponse> {
  const params = new URLSearchParams();
  if (assigneeId) params.append("assignee_id", assigneeId);
  if (search) params.append("search", search);
  const query = params.toString() ? `?${params.toString()}` : "";
  return fetchJSON<WorklistResponse>(`/api/worklist${query}`);
}
