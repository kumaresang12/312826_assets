/**
 * TypeScript types for AIRE Worklist API
 */

// ===== Enums as String Literal Unions =====
export type TaskStatus = 'completed' | 'input_required' | 'pending' | 'in_progress';
export type ProjectStatus = 'active' | 'completed' | 'on_hold';

// ===== Client Types =====
export interface Client {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

// ===== Project Types =====
export interface Project {
  id: string;
  client_id: string;
  name: string;
  description: string;
  status: ProjectStatus;
}

// ===== Step Types =====
export interface Step {
  id: string;
  project_id: string;
  phase: string;
  stage: string;
  order: number;
}

// ===== User Types =====
export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar_url: string | null;
}

// ===== Task Types =====
export interface Task {
  id: string;
  step_id: string;
  assigned_to: string;
  task_type: string;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskUpdate {
  status?: TaskStatus;
  task_type?: string;
  due_date?: string | null;
}

// ===== Task With Details (for worklist display) =====
export interface TaskWithDetails {
  id: string;
  client: Client;
  project: Project;
  step: Step;
  task_type: string;
  status: TaskStatus;
  assigned_to: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

// ===== Chat Types =====
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  last_message: string | null;
  updated_at: string;
}

// ===== Pagination Types =====
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

// ===== Filter Types =====
export interface AppliedFilters {
  client_ids: string[];
  project_ids: string[];
  statuses: TaskStatus[];
  search: string | null;
}

export interface FilterOption {
  id: string;
  name: string;
  count: number;
}

export interface FilterCategory {
  category: string;
  options: FilterOption[];
}

export interface FiltersResponse {
  categories: FilterCategory[];
}

// ===== Worklist Response =====
export interface WorklistResponse {
  data: TaskWithDetails[];
  pagination: PaginationMeta;
  filters: AppliedFilters;
}

// ===== API Query Parameters =====
export interface WorklistParams {
  page?: number;
  limit?: number;
  search?: string;
  client_ids?: string[];
  project_ids?: string[];
  statuses?: TaskStatus[];
}
