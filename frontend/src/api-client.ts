/**
 * API client for Worklist application
 */
import type {
  WorklistTask,
  WorklistTaskUpdate,
  ClientGroup,
  Client,
  Project,
  TaskStatus,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function getTasks(filters?: {
  client_id?: string;
  project_id?: string;
  status?: TaskStatus;
  search?: string;
}): Promise<WorklistTask[]> {
  const params = new URLSearchParams();
  if (filters?.client_id) params.set("client_id", filters.client_id);
  if (filters?.project_id) params.set("project_id", filters.project_id);
  if (filters?.status) params.set("status", filters.status);
  if (filters?.search) params.set("search", filters.search);

  const query = params.toString();
  const url = `${BASE}/api/tasks${query ? `?${query}` : ""}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch tasks");
  return res.json();
}

export async function getTask(taskId: string): Promise<WorklistTask> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`);
  if (!res.ok) throw new Error("Failed to fetch task");
  return res.json();
}

export async function updateTask(
  taskId: string,
  data: WorklistTaskUpdate
): Promise<WorklistTask> {
  const res = await fetch(`${BASE}/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update task");
  return res.json();
}

export async function getGroupedTasks(filters?: {
  client_ids?: string[];
  project_ids?: string[];
  statuses?: TaskStatus[];
  search?: string;
}): Promise<ClientGroup[]> {
  const params = new URLSearchParams();
  if (filters?.client_ids?.length)
    params.set("client_ids", filters.client_ids.join(","));
  if (filters?.project_ids?.length)
    params.set("project_ids", filters.project_ids.join(","));
  if (filters?.statuses?.length)
    params.set("statuses", filters.statuses.join(","));
  if (filters?.search) params.set("search", filters.search);

  const query = params.toString();
  const url = `${BASE}/api/tasks/grouped${query ? `?${query}` : ""}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch grouped tasks");
  return res.json();
}

export async function getClients(): Promise<Client[]> {
  const res = await fetch(`${BASE}/api/clients`);
  if (!res.ok) throw new Error("Failed to fetch clients");
  return res.json();
}

export async function getProjects(): Promise<Project[]> {
  const res = await fetch(`${BASE}/api/projects`);
  if (!res.ok) throw new Error("Failed to fetch projects");
  return res.json();
}
