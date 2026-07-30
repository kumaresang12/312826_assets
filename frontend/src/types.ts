/**
 * TypeScript types for AIRE Worklist API.
 */

export type TaskStatus = "REVIEW" | "COMPLETED" | "INPUT_REQUIRED" | "APPROVAL";

export interface TaskResponse {
  id: string;
  step: string;
  name: string;
  status: TaskStatus;
  actions: string[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  stepCount: number;
  taskCount: number;
  tasks: TaskResponse[];
}

export interface ClientResponse {
  id: string;
  name: string;
  projectCount: number;
  taskCount: number;
  projects: ProjectResponse[];
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalResults: number;
}

export interface WorklistResponse {
  totalTasks: number;
  totalClients: number;
  clients: ClientResponse[];
  pagination: PaginationInfo;
}

export interface FlatTaskResponse {
  id: string;
  clientName: string;
  clientId: string;
  projectName: string;
  projectId: string;
  stepName: string;
  stepId: string;
  taskName: string;
  status: TaskStatus;
  actions: string[];
}

export interface FlatWorklistResponse {
  totalTasks: number;
  totalClients: number;
  tasks: FlatTaskResponse[];
  pagination: PaginationInfo;
}

export interface ClientFilterOption {
  id: string;
  name: string;
}

export interface ProjectFilterOption {
  id: string;
  name: string;
  clientId: string;
}

export interface FilterOptionsResponse {
  clients: ClientFilterOption[];
  projects: ProjectFilterOption[];
  statuses: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatarUrl: string | null;
}

export interface TaskUpdate {
  status: TaskStatus;
}

export interface FilterState {
  clientIds: string[];
  projectIds: string[];
  statuses: TaskStatus[];
  search: string;
}
