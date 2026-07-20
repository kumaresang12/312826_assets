/**
 * TypeScript interfaces for Worklist API
 */

export type TaskStatus = "Review" | "Approval" | "Input Required";

export interface Client {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
}

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: string;
  status: TaskStatus;
  completed: boolean;
}

export interface WorklistTaskUpdate {
  completed?: boolean;
  status?: TaskStatus;
}

export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface FilterState {
  client_ids: string[];
  project_ids: string[];
  statuses: TaskStatus[];
  search: string;
}
