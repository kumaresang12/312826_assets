export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
}
export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatar_url?: string;
}
export interface Task {
  id: string;
  name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'Pending' | 'Completed';
}
export interface Step {
  id: string;
  name: string;
  tasks: Task[];
}
export interface Project {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: Step[];
}
export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: Project[];
}
export interface WorklistResponse {
  clients: Client[];
  total_tasks: number;
  total_clients: number;
}
export interface FiltersResponse {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  statuses: string[];
}
export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  page?: number;
  page_size?: number;
}