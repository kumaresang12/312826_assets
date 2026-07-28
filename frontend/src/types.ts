export type TaskStatus = "Review" | "Mark as Completed" | "Approval" | "Completed" | "Input Required";

export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
}

export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
}

export interface Project {
  id: string;
  client_id: string;
  name: string;
  step_count: number;
  task_count: number;
}

export interface Step {
  id: string;
  project_id: string;
  name: string;
}

export interface Task {
  id: string;
  step_id: string;
  assigned_user_id: string;
  name: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  step_id: string;
  assigned_user_id: string;
  name: string;
  status: TaskStatus;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface WorklistTask {
  id: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  name: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface StepGroup {
  id: string;
  name: string;
  tasks: Task[];
}

export interface ProjectGroup {
  id: string;
  client_id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: StepGroup[];
}

export interface ClientGroup {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface WorklistResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
}

export interface FlatWorklistResponse {
  tasks: WorklistTask[];
  total: number;
  page: number;
  page_size: number;
}

export interface WorklistFilterRequest {
  clients: string[];
  projects: string[];
  steps: string[];
  tasks: string[];
  statuses: TaskStatus[];
  page: number;
  page_size: number;
}

export interface HealthResponse {
  status: "ok";
}
