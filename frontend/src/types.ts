/**
 * TypeScript types for AIRE Worklist API
 */

export type TaskStatus = "Approval" | "Completed" | "Input Required" | "Review";

export interface ClientBase {
  id: string;
  name: string;
}

export interface ProjectBase {
  id: string;
  name: string;
}

export interface StepInfo {
  phase: string;
  name: string;
}

export interface TaskInfo {
  id: string;
  name: string;
  description: string;
}

export interface UserBase {
  id: string;
  name: string;
}

export interface WorklistItem {
  id: string;
  client: ClientBase;
  project: ProjectBase;
  step: StepInfo;
  task: TaskInfo;
  status: TaskStatus;
  assignee: UserBase;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalResults: number;
  resultsPerPage: number;
}

export interface WorklistResponse {
  data: WorklistItem[];
  pagination: PaginationInfo;
}

export interface StatusUpdateRequest {
  status: TaskStatus;
  comment?: string;
}

export interface StatusUpdateResponse {
  id: string;
  status: TaskStatus;
  updatedAt: string;
  updatedBy: string;
}

export interface FilterOptions {
  clients: ClientBase[];
  statuses: string[];
  projects: ProjectBase[];
}

export interface WorklistParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string[];
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
