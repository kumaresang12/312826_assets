/**
 * API client for AIRE Worklist
 */
import type {
  ClientSummary,
  ProjectSummary,
  RecentChat,
  StatusOption,
  StepSummary,
  Task,
  TaskStatus,
  UserProfile,
  WorklistResponse,
  WorklistSummaryResponse,
} from "./types";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface WorklistParams {
  page?: number;
  pageSize?: number;
  search?: string;
  clientIds?: string[];
  projectIds?: string[];
  stepIds?: string[];
  statuses?: TaskStatus[];
}

export async function getWorklist(params?: WorklistParams): Promise<WorklistResponse> {
  const searchParams = new URLSearchParams();
  
  if (params?.page) searchParams.set("page", params.page.toString());
  if (params?.pageSize) searchParams.set("pageSize", params.pageSize.toString());
  if (params?.search) searchParams.set("search", params.search);
  if (params?.clientIds) {
    params.clientIds.forEach((id) => searchParams.append("clientIds", id));
  }
  if (params?.projectIds) {
    params.projectIds.forEach((id) => searchParams.append("projectIds", id));
  }
  if (params?.stepIds) {
    params.stepIds.forEach((id) => searchParams.append("stepIds", id));
  }
  if (params?.statuses) {
    params.statuses.forEach((status) => searchParams.append("statuses", status));
  }
  
  const query = searchParams.toString();
  const url = `${BASE}/api/worklist${query ? `?${query}` : ""}`;
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist: ${response.statusText}`);
  }
  return response.json();
}

export async function getWorklistSummary(): Promise<WorklistSummaryResponse> {
  const response = await fetch(`${BASE}/api/worklist/summary`);
  if (!response.ok) {
    throw new Error(`Failed to fetch worklist summary: ${response.statusText}`);
  }
  return response.json();
}

export async function updateTaskStatus(taskId: string, status: TaskStatus): Promise<Task> {
  const response = await fetch(`${BASE}/api/tasks/${taskId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    throw new Error(`Failed to update task status: ${response.statusText}`);
  }
  return response.json();
}

export async function getClients(): Promise<ClientSummary[]> {
  const response = await fetch(`${BASE}/api/clients`);
  if (!response.ok) {
    throw new Error(`Failed to fetch clients: ${response.statusText}`);
  }
  return response.json();
}

export async function getProjects(clientId?: string): Promise<ProjectSummary[]> {
  const url = clientId 
    ? `${BASE}/api/projects?clientId=${clientId}`
    : `${BASE}/api/projects`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.statusText}`);
  }
  return response.json();
}

export async function getSteps(projectId?: string): Promise<StepSummary[]> {
  const url = projectId 
    ? `${BASE}/api/steps?projectId=${projectId}`
    : `${BASE}/api/steps`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch steps: ${response.statusText}`);
  }
  return response.json();
}

export async function getStatuses(): Promise<StatusOption[]> {
  const response = await fetch(`${BASE}/api/statuses`);
  if (!response.ok) {
    throw new Error(`Failed to fetch statuses: ${response.statusText}`);
  }
  return response.json();
}

export async function getCurrentUser(): Promise<UserProfile> {
  const response = await fetch(`${BASE}/api/users/me`);
  if (!response.ok) {
    throw new Error(`Failed to fetch current user: ${response.statusText}`);
  }
  return response.json();
}

export async function getRecentChats(): Promise<RecentChat[]> {
  const response = await fetch(`${BASE}/api/users/me/recent-chats`);
  if (!response.ok) {
    throw new Error(`Failed to fetch recent chats: ${response.statusText}`);
  }
  return response.json();
}
