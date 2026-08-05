/**
 * API Client for AIRE Worklist
 */

import type {
  ActivityEntry,
  AddNoteRequest,
  AssignRequest,
  AvailabilityStatus,
  BreachedTicket,
  Category,
  CategoryCount,
  DashboardSummary,
  Employee,
  EmployeeCreate,
  EmployeeListResponse,
  EmployeeUpdate,
  EmployeeWorkload,
  FilterOptions,
  InternalNote,
  Priority,
  PriorityBreakdown,
  Request,
  RequestCreate,
  RequestListResponse,
  RequestStatus,
  RequestUpdate,
  RequestWithDetails,
  SLAHealth,
  StatusBreakdown,
  Task,
  TaskStatus,
  TaskUpdate,
  WorklistResponse,
} from './types';

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// ============================================================================
// Health Check
// ============================================================================

export async function healthCheck(): Promise<{ status: string; service: string }> {
  const response = await fetch(`${BASE}/api/health`);
  if (!response.ok) throw new Error('Health check failed');
  return response.json();
}

// ============================================================================
// Worklist APIs
// ============================================================================

export async function getWorklist(params?: {
  assignee_id?: string;
  q?: string;
  status?: TaskStatus;
}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  if (params?.assignee_id) searchParams.set('assignee_id', params.assignee_id);
  if (params?.q) searchParams.set('q', params.q);
  if (params?.status) searchParams.set('status', params.status);
  
  const query = searchParams.toString();
  const response = await fetch(`${BASE}/api/v1/worklist${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch worklist');
  return response.json();
}

export async function searchWorklist(params?: {
  q?: string;
  client_ids?: string;
  status?: TaskStatus;
}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set('q', params.q);
  if (params?.client_ids) searchParams.set('client_ids', params.client_ids);
  if (params?.status) searchParams.set('status', params.status);
  
  const query = searchParams.toString();
  const response = await fetch(`${BASE}/api/v1/worklist/search${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to search worklist');
  return response.json();
}

export async function getWorklistFilters(): Promise<FilterOptions> {
  const response = await fetch(`${BASE}/api/v1/worklist/filters`);
  if (!response.ok) throw new Error('Failed to fetch filters');
  return response.json();
}

// ============================================================================
// Task APIs
// ============================================================================

export async function getTasks(): Promise<Task[]> {
  const response = await fetch(`${BASE}/api/v1/tasks`);
  if (!response.ok) throw new Error('Failed to fetch tasks');
  return response.json();
}

export async function getTask(taskId: string): Promise<Task> {
  const response = await fetch(`${BASE}/api/v1/tasks/${taskId}`);
  if (!response.ok) throw new Error('Task not found');
  return response.json();
}

export async function updateTaskStatus(taskId: string, data: TaskUpdate): Promise<Task> {
  const response = await fetch(`${BASE}/api/v1/tasks/${taskId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update task');
  return response.json();
}

// ============================================================================
// Request APIs
// ============================================================================

export async function getRequests(params?: {
  status?: RequestStatus;
  priority?: Priority;
  category?: Category;
  assignee?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<RequestListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set('status', params.status);
  if (params?.priority) searchParams.set('priority', params.priority);
  if (params?.category) searchParams.set('category', params.category);
  if (params?.assignee) searchParams.set('assignee', params.assignee);
  if (params?.q) searchParams.set('q', params.q);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  
  const query = searchParams.toString();
  const response = await fetch(`${BASE}/api/v1/requests${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch requests');
  return response.json();
}

export async function getRequest(requestId: string): Promise<RequestWithDetails> {
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}`);
  if (!response.ok) throw new Error('Request not found');
  return response.json();
}

export async function createRequest(data: RequestCreate): Promise<Request> {
  const response = await fetch(`${BASE}/api/v1/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create request');
  return response.json();
}

export async function updateRequest(
  requestId: string,
  data: RequestUpdate,
  actorId?: string
): Promise<Request> {
  const params = actorId ? `?actor_id=${actorId}` : '';
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}${params}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update request');
  return response.json();
}

export async function assignRequest(
  requestId: string,
  data: AssignRequest,
  actorId: string
): Promise<Request> {
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}/assign?actor_id=${actorId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to assign request');
  return response.json();
}

export async function addNote(
  requestId: string,
  data: AddNoteRequest,
  authorId: string
): Promise<InternalNote> {
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}/notes?author_id=${authorId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to add note');
  return response.json();
}

export async function getRequestActivity(requestId: string): Promise<ActivityEntry[]> {
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}/activity`);
  if (!response.ok) throw new Error('Failed to fetch activity');
  return response.json();
}

export async function getRequestNotes(requestId: string): Promise<InternalNote[]> {
  const response = await fetch(`${BASE}/api/v1/requests/${requestId}/notes`);
  if (!response.ok) throw new Error('Failed to fetch notes');
  return response.json();
}

// ============================================================================
// Employee APIs
// ============================================================================

export async function getEmployees(params?: {
  q?: string;
  availability?: AvailabilityStatus;
  page?: number;
  limit?: number;
}): Promise<EmployeeListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.q) searchParams.set('q', params.q);
  if (params?.availability) searchParams.set('availability', params.availability);
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  
  const query = searchParams.toString();
  const response = await fetch(`${BASE}/api/v1/employees${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch employees');
  return response.json();
}

export async function getAvailableEmployees(params?: {
  skills?: string;
  category?: Category;
}): Promise<Employee[]> {
  const searchParams = new URLSearchParams();
  if (params?.skills) searchParams.set('skills', params.skills);
  if (params?.category) searchParams.set('category', params.category);
  
  const query = searchParams.toString();
  const response = await fetch(`${BASE}/api/v1/employees/available${query ? `?${query}` : ''}`);
  if (!response.ok) throw new Error('Failed to fetch available employees');
  return response.json();
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  const response = await fetch(`${BASE}/api/v1/employees/${employeeId}`);
  if (!response.ok) throw new Error('Employee not found');
  return response.json();
}

export async function createEmployee(data: EmployeeCreate): Promise<Employee> {
  const response = await fetch(`${BASE}/api/v1/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to create employee');
  return response.json();
}

export async function updateEmployee(employeeId: string, data: EmployeeUpdate): Promise<Employee> {
  const response = await fetch(`${BASE}/api/v1/employees/${employeeId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to update employee');
  return response.json();
}

// ============================================================================
// Dashboard APIs
// ============================================================================

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await fetch(`${BASE}/api/v1/dashboard/summary`);
  if (!response.ok) throw new Error('Failed to fetch dashboard summary');
  return response.json();
}

export async function getTicketsByStatus(): Promise<StatusBreakdown[]> {
  const response = await fetch(`${BASE}/api/v1/dashboard/tickets-by-status`);
  if (!response.ok) throw new Error('Failed to fetch tickets by status');
  return response.json();
}

export async function getTicketsByPriority(): Promise<PriorityBreakdown[]> {
  const response = await fetch(`${BASE}/api/v1/dashboard/tickets-by-priority`);
  if (!response.ok) throw new Error('Failed to fetch tickets by priority');
  return response.json();
}

export async function getTopCategories(): Promise<CategoryCount[]> {
  const response = await fetch(`${BASE}/api/v1/dashboard/top-categories`);
  if (!response.ok) throw new Error('Failed to fetch top categories');
  return response.json();
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  const response = await fetch(`${BASE}/api/v1/dashboard/employee-workload`);
  if (!response.ok) throw new Error('Failed to fetch employee workload');
  return response.json();
}

export async function getSLAHealth(): Promise<SLAHealth> {
  const response = await fetch(`${BASE}/api/v1/dashboard/sla-health`);
  if (!response.ok) throw new Error('Failed to fetch SLA health');
  return response.json();
}

export async function getBreachedTickets(): Promise<BreachedTicket[]> {
  const response = await fetch(`${BASE}/api/v1/dashboard/breached-tickets`);
  if (!response.ok) throw new Error('Failed to fetch breached tickets');
  return response.json();
}
