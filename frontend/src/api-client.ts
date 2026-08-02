/** API client for AIRE-Worklist */

import type {
  AssignRequest,
  Case,
  CaseCreate,
  CaseListResponse,
  CaseUpdate,
  CategoryCount,
  DashboardMetrics,
  Employee,
  EmployeeListResponse,
  EmployeeWorkload,
  MonthlyReport,
  PriorityDistribution,
  SLAHealth,
  StatusBoard,
  TaskStatus,
  WorklistResponse,
  WorklistTask,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// Helper for fetch calls
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${url}`, {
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

// Cases API
export async function getCases(params?: {
  status?: string;
  priority?: string;
  category?: string;
  assignee_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<CaseListResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return fetchJson(`/api/cases${query ? `?${query}` : ""}`);
}

export async function getCase(caseId: string): Promise<Case> {
  return fetchJson(`/api/cases/${caseId}`);
}

export async function createCase(data: CaseCreate): Promise<Case> {
  return fetchJson("/api/cases", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateCase(
  caseId: string,
  data: CaseUpdate
): Promise<Case> {
  return fetchJson(`/api/cases/${caseId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function assignCase(
  caseId: string,
  data: AssignRequest
): Promise<Case> {
  return fetchJson(`/api/cases/${caseId}/assign`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function addCaseNote(
  caseId: string,
  content: string,
  performedBy: string
): Promise<void> {
  await fetchJson(`/api/cases/${caseId}/notes`, {
    method: "POST",
    body: JSON.stringify({ content, performed_by: performedBy }),
  });
}

// Employees API
export async function getEmployees(params?: {
  search?: string;
  availability?: string;
}): Promise<EmployeeListResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return fetchJson(`/api/employees${query ? `?${query}` : ""}`);
}

export async function getEmployee(employeeId: string): Promise<Employee> {
  return fetchJson(`/api/employees/${employeeId}`);
}

export async function getAvailableEmployees(): Promise<Employee[]> {
  return fetchJson("/api/assignments/available");
}

// Dashboard API
export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  return fetchJson("/api/dashboard/metrics");
}

export async function getStatusBoard(): Promise<StatusBoard> {
  return fetchJson("/api/dashboard/status-board");
}

export async function getPriorityDistribution(): Promise<PriorityDistribution> {
  return fetchJson("/api/dashboard/priority-distribution");
}

export async function getCategoryCountsApi(): Promise<CategoryCount[]> {
  return fetchJson("/api/dashboard/category-counts");
}

export async function getEmployeeWorkload(): Promise<EmployeeWorkload[]> {
  return fetchJson("/api/dashboard/workload");
}

export async function getSLAHealth(): Promise<SLAHealth> {
  return fetchJson("/api/dashboard/sla-health");
}

// Reports API
export async function getMonthlyReport(month?: string): Promise<MonthlyReport> {
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  return fetchJson(`/api/reports/monthly${query}`);
}

export async function exportReport(
  format: string,
  month?: string
): Promise<{ success: boolean; download_url: string }> {
  return fetchJson("/api/reports/export", {
    method: "POST",
    body: JSON.stringify({ format, month }),
  });
}

// Worklist API
export async function getWorklist(params?: {
  client?: string;
  project?: string;
  status?: string;
  search?: string;
  page?: number;
  page_size?: number;
}): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        searchParams.append(key, String(value));
      }
    });
  }
  const query = searchParams.toString();
  return fetchJson(`/api/worklist${query ? `?${query}` : ""}`);
}

export async function updateWorklistTaskStatus(
  taskId: string,
  status: TaskStatus
): Promise<WorklistTask> {
  return fetchJson(`/api/worklist/${taskId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// Alias for updateWorklistTaskStatus
export const updateTaskStatus = updateWorklistTaskStatus;

// Filter options API
export async function getClientOptions(): Promise<string[]> {
  return fetchJson("/api/filters/clients");
}

export async function getProjectOptions(): Promise<string[]> {
  return fetchJson("/api/filters/projects");
}
