/**
 * TypeScript interfaces for AIRE Worklist API.
 */

export type TaskStatus = "pending" | "in_progress" | "input_required" | "completed";

export type ProjectStatus = "active" | "on_hold" | "completed";

export interface Client {
  id: string;
  name: string;
  code: string;
}

export interface Project {
  id: string;
  client_id: string;
  name: string;
  status: ProjectStatus;
}

export interface Step {
  id: string;
  project_id: string;
  name: string;
  phase: string;
  order: number;
}

export interface Task {
  id: string;
  step_id: string;
  name: string;
  status: TaskStatus;
  assigned_user_id: string;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  step_id: string;
  name: string;
  status?: TaskStatus;
  assigned_user_id: string;
  due_date?: string | null;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatar_url: string | null;
}

export interface RecentChat {
  id: string;
  project_id: string;
  project_name: string;
  last_message_at: string;
}

export interface TaskWithDetails {
  id: string;
  client: Client;
  project: Project;
  step: Step;
  task_name: string;
  status: TaskStatus;
  assigned_to: string;
  created_at: string;
  updated_at: string;
}

export interface PaginationInfo {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistResponse {
  data: TaskWithDetails[];
  pagination: PaginationInfo;
}

export interface FilterOptions {
  clients: Client[];
  statuses: TaskStatus[];
}

export interface UserProfileResponse {
  user: UserProfile;
  recent_chats: RecentChat[];
}

export type SortOrder = "asc" | "desc";

export type SortColumn = "client" | "project" | "step" | "task" | "status";

export interface WorklistFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  clientIds?: string[];
  sortBy?: SortColumn;
  sortOrder?: SortOrder;
}
