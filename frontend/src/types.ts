/**
 * TypeScript types for the Worklist application.
 */

export type TaskStatus = "Review" | "Approval" | "Input Required" | "Completed";

export interface Client {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
}

export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step: string;
  task: string;
  status: TaskStatus;
}

export interface TaskCreate {
  client_id: string;
  project_id: string;
  step: string;
  task: string;
  status: TaskStatus;
}

export interface TaskUpdate {
  status?: TaskStatus;
  step?: string;
  task?: string;
}

export interface TasksResponse {
  tasks: Task[];
  total: number;
  page: number;
  per_page: number;
}

export interface ClientWithStats {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
}

export interface ProjectWithStats {
  id: string;
  name: string;
  client_id: string;
  step_count: number;
  task_count: number;
}

export interface TaskFilters {
  client_id?: string;
  project_id?: string;
  status?: TaskStatus;
  search?: string;
}
