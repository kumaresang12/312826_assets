/**
 * TypeScript types for the worklist application.
 */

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

export interface Task {
  id: string;
  step: string;
  task_name: string;
  status: TaskStatus;
  client_id: string;
  project_id: string;
}

export interface TaskWithDetails extends Task {
  client_name: string;
  project_name: string;
}

export interface TaskCreate {
  step: string;
  task_name: string;
  status: TaskStatus;
  client_id: string;
  project_id: string;
}

export interface TaskUpdate {
  step?: string;
  task_name?: string;
  status?: TaskStatus;
  client_id?: string;
  project_id?: string;
}

export interface GroupedProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  tasks: TaskWithDetails[];
}

export interface GroupedClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}

export interface PaginatedTasks {
  items: TaskWithDetails[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface FilterOptions {
  clients: Client[];
  projects: Project[];
  statuses: string[];
}

export interface TaskFilters {
  client_id?: string;
  project_id?: string;
  status?: TaskStatus;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface GroupedTaskFilters {
  client_ids?: string[];
  project_ids?: string[];
  statuses?: TaskStatus[];
  search?: string;
}
