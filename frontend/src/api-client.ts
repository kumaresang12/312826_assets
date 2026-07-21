import {
  TasksResponse,
  ClientsResponse,
  ProjectsResponse,
  Task,
  TaskUpdate,
  TaskFilters,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function getTasks(
  filters?: TaskFilters,
  page = 1,
  perPage = 10
): Promise<TasksResponse> {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("per_page", String(perPage));

  if (filters?.search) {
    params.set("search", filters.search);
  }
  if (filters?.clientIds && filters.clientIds.length > 0) {
    params.set("client_ids", filters.clientIds.join(","));
  }
  if (filters?.projectIds && filters.projectIds.length > 0) {
    params.set("project_ids", filters.projectIds.join(","));
  }
  if (filters?.statuses && filters.statuses.length > 0) {
    params.set("statuses", filters.statuses.join(","));
  }

  const response = await fetch(`${BASE}/api/tasks?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Failed to fetch tasks");
  }
  return response.json();
}

export async function getClients(): Promise<ClientsResponse> {
  const response = await fetch(`${BASE}/api/clients`);
  if (!response.ok) {
    throw new Error("Failed to fetch clients");
  }
  return response.json();
}

export async function getProjects(): Promise<ProjectsResponse> {
  const response = await fetch(`${BASE}/api/projects`);
  if (!response.ok) {
    throw new Error("Failed to fetch projects");
  }
  return response.json();
}

export async function updateTask(
  taskId: string,
  update: TaskUpdate
): Promise<Task> {
  const response = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(update),
  });
  if (!response.ok) {
    throw new Error("Failed to update task");
  }
  return response.json();
}
