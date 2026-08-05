/**
 * TypeScript types for AIRE Worklist API
 */

// Enums as string literal unions
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'ON_HOLD';
export type TaskType = 'REVIEW' | 'APPROVAL' | 'IMPLEMENTATION_REVIEW' | 'PERFORMANCE_TESTING' | 'SECURITY_PATCHING';
export type ActionType = 'MARK_COMPLETE' | 'APPROVE' | 'REJECT' | 'REQUEST_INFO';

// Client types
export interface ClientRef {
  id: string;
  name: string;
}

export interface ClientFilterOption {
  id: string;
  name: string;
  task_count: number;
}

// Project types
export interface ProjectRef {
  id: string;
  name: string;
}

// Step types
export interface StepRef {
  id: string;
  name: string;
  phase: string;
}

// Task types
export interface TaskRef {
  id: string;
  type: TaskType;
  title: string;
  description: string;
}

// Worklist types
export interface WorklistItem {
  id: string;
  client: ClientRef;
  project: ProjectRef;
  step: StepRef;
  task: TaskRef;
  status: TaskStatus;
  actions: ActionType[];
  assigned_at: string;
  due_date: string | null;
}

export interface Pagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface WorklistResponse {
  data: WorklistItem[];
  pagination: Pagination;
}

// Action types
export interface ActionRequest {
  action: ActionType;
  comment?: string;
  metadata?: Record<string, unknown>;
}

export interface ActionTaskResult {
  id: string;
  status: TaskStatus;
  updated_at: string;
  action_by: string;
}

export interface ActionResponse {
  success: boolean;
  task: ActionTaskResult;
  message: string;
}

// Filter types
export interface StatusFilterOption {
  value: TaskStatus;
  label: string;
  count: number;
}

export interface TaskTypeFilterOption {
  value: TaskType;
  label: string;
}

export interface FiltersResponse {
  clients: ClientFilterOption[];
  statuses: StatusFilterOption[];
  task_types: TaskTypeFilterOption[];
}

// User types
export interface UserPreferences {
  default_page_size: number;
  theme: string;
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar: string | null;
  preferences: UserPreferences;
}

// Health check
export interface HealthResponse {
  status: string;
  version: string;
}

// Query params for worklist
export interface WorklistQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  clientIds?: string[];
  statuses?: TaskStatus[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
