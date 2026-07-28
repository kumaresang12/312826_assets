import type {
  Client,
  FlatWorklistResponse,
  HealthResponse,
  Step,
  Task,
  TaskCreate,
  TaskStatusUpdate,
  User,
  WorklistFilterRequest,
  WorklistResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/api/health");
}

export async function getUserProfile(): Promise<User> {
  return request<User>("/api/v1/user/profile");
}

export async function getClients(): Promise<Client[]> {
  return request<Client[]>("/api/v1/clients");
}

export async function getSteps(): Promise<Step[]> {
  return request<Step[]>("/api/v1/steps");
}

export async function getWorklist(search?: string): Promise<WorklistResponse> {
  const params = search ? `?search=${encodeURIComponent(search)}` : "";
  return request<WorklistResponse>(`/api/v1/worklist${params}`);
}

export async function searchWorklist(q: string, page = 1, pageSize = 10): Promise<FlatWorklistResponse> {
  const params = new URLSearchParams({ q, page: String(page), page_size: String(pageSize) });
  return request<FlatWorklistResponse>(`/api/v1/worklist/search?${params.toString()}`);
}

export async function filterWorklist(payload: WorklistFilterRequest): Promise<FlatWorklistResponse> {
  return request<FlatWorklistResponse>("/api/v1/worklist/filter", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createTask(payload: TaskCreate): Promise<Task> {
  return request<Task>("/api/v1/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getTask(taskId: string): Promise<Task> {
  return request<Task>(`/api/v1/tasks/${taskId}`);
}

export async function updateTaskStatus(taskId: string, payload: TaskStatusUpdate): Promise<Task> {
  return request<Task>(`/api/v1/tasks/${taskId}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
