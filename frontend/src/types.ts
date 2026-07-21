export type TaskStatus = "Review" | "Approval" | "Input Required" | "Completed";

export interface Task {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  status: TaskStatus;
  due_date: string | null;
}

export interface TaskCreate {
  name: string;
  client_id: string;
  project_id: string;
  step_id: string;
  status: TaskStatus;
}

export interface TaskUpdate {
  name?: string;
  status?: TaskStatus;
  due_date?: string | null;
}

export interface Client {
  id: string;
  name: string;
}

export interface ClientWithCounts extends Client {
  project_count: number;
  task_count: number;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
}

export interface ProjectWithCounts extends Project {
  step_count: number;
  task_count: number;
}

export interface Step {
  id: string;
  name: string;
  project_id: string;
}

export interface TasksResponse {
  tasks: Task[];
  total: number;
  page: number;
  per_page: number;
}

export interface TaskFilters {
  search?: string;
  clientIds?: string[];
  projectIds?: string[];
  statuses?: TaskStatus[];
  page?: number;
  perPage?: number;
}
