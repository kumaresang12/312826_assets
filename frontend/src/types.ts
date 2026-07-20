export type TaskStatus = 'Review' | 'Approval' | 'Input Required' | 'Completed';

export interface Client {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
}

export interface TaskDetail {
  id: string;
  name: string;
  status: TaskStatus;
  completed: boolean;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
}

export interface TasksResponse {
  tasks: TaskDetail[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface GroupedTaskItem {
  step_name: string;
  task_name: string;
  status: TaskStatus;
  completed: boolean;
  task_id: string;
}

export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItem[];
}

export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}

export interface GroupedTasksResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
}

export interface FilterOptions {
  clients: Client[];
  projects: Project[];
  tasks: string[];
}

export interface MarkCompletedRequest {
  task_id: string;
}

export interface MarkCompletedResponse {
  success: boolean;
  task: TaskDetail | null;
}

export interface HealthResponse {
  status: string;
  version: string;
}

export interface FilterState {
  clientIds: string[];
  projectIds: string[];
  taskNames: string[];
}
