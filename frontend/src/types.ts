/**
 * TypeScript interfaces for AIRE Worklist API
 */

export type TaskStatus = "Review" | "Completed" | "Input Required" | "Approval";

export interface Task {
  id: string;
  step_id: string;
  name: string;
  status: TaskStatus;
  assignee_id: string;
  created_at: string;
  updated_at: string;
}

export interface Step {
  id: string;
  project_id: string;
  name: string;
  phase: string | null;
  tasks: Task[];
}

export interface Project {
  id: string;
  client_id: string;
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

export interface ClientSummary {
  id: string;
  name: string;
}

export interface ProjectSummary {
  id: string;
  client_id: string;
  name: string;
}

export interface StepSummary {
  id: string;
  project_id: string;
  name: string;
}

export interface StatusOption {
  value: string;
  label: string;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Summary {
  total_tasks: number;
  total_clients: number;
}

export interface WorklistResponse {
  clients: Client[];
  pagination: Pagination;
  summary: Summary;
}

export interface WorklistSummaryResponse {
  total_tasks: number;
  total_clients: number;
  total_projects: number;
  status_counts: Record<string, number>;
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar_url: string | null;
}

export interface RecentChat {
  id: string;
  project_id: string;
  project_name: string;
  last_message_at: string;
}

export interface FilterState {
  search: string;
  clientIds: string[];
  projectIds: string[];
  stepIds: string[];
  statuses: TaskStatus[];
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}
