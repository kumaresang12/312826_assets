import type {
  Task,
  TaskUpdate,
  Client,
  ClientWithCounts,
  ProjectWithCounts,
  TasksResponse,
  TaskFilters,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function getTasks(filters?: TaskFilters): Promise<TasksResponse> {
  const params = new URLSearchParams();
  if (filters?.search) params.append("search", filters.search);
  if (filters?.clientIds && filters.clientIds.length > 0) {
    filters.clientIds.forEach((id) => params.append("client_id", id));
  }
  if (filters?.projectIds && filters.projectIds.length > 0) {
    filters.projectIds.forEach((id) => params.append("project_id", id));
  }
  if (filters?.statuses && filters.statuses.length > 0) {
    filters.statuses.forEach((s) => params.append("status", s));
  }
  if (filters?.page) params.append("page", String(filters.page));
  if (filters?.perPage) params.append("per_page", String(filters.perPage));

  const queryString = params.toString();
  const url = `${BASE}/api/tasks${queryString ? `?${queryString}` : ""}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch tasks");
  return res.json();
}

export async function updateTask(id: string, data: TaskUpdate): Promise<Task> {
  const res = await fetch(`${BASE}/api/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update task");
  return res.json();
}

export async function getClients(): Promise<Client[]> {
  const res = await fetch(`${BASE}/api/clients`);
  if (!res.ok) throw new Error("Failed to fetch clients");
  return res.json();
}

export async function getClientsGrouped(): Promise<ClientWithCounts[]> {
  const res = await fetch(`${BASE}/api/clients/grouped`);
  if (!res.ok) throw new Error("Failed to fetch clients grouped");
  return res.json();
}

export async function getClientProjectsGrouped(clientId: string): Promise<ProjectWithCounts[]> {
  const res = await fetch(`${BASE}/api/clients/${clientId}/projects`);
  if (!res.ok) throw new Error("Failed to fetch client projects");
  return res.json();
}

export async function getProjectTasks(projectId: string): Promise<Task[]> {
  const res = await fetch(`${BASE}/api/projects/${projectId}/tasks`);
  if (!res.ok) throw new Error("Failed to fetch project tasks");
  return res.json();
}
