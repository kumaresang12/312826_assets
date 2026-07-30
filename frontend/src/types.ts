/**
 * TypeScript types for AIRE Worklist API
 */

export type TaskStatus = "Review" | "Approval" | "Input Required" | "Completed";

export interface WorklistTask {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_name: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface WorklistResponse {
  items: WorklistTask[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar_url: string | null;
}

export interface Chat {
  id: string;
  title: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ChatCreate {
  title: string;
}

export interface ChatListResponse {
  items: Chat[];
  total: number;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
  phase: string | null;
  created_at: string;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
}

export interface WorklistFilters {
  page?: number;
  limit?: number;
  search?: string;
}
