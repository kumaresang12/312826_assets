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
  status: TaskStatus;
}

export interface TaskUpdate {
  status?: TaskStatus;
}

export interface TasksResponse {
  tasks: Task[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface ClientsResponse {
  clients: Client[];
}

export interface ProjectsResponse {
  projects: Project[];
}

export interface TaskFilters {
  search?: string;
  clientIds?: string[];
  projectIds?: string[];
  statuses?: string[];
}
