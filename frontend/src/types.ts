export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TaskRequest {
  title: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  due_date?: string;
  category_id?: string;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  due_date: string | null;
  completed: boolean;
  category_id: string | null;
  category_name: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface CategoryRequest {
  name: string;
  color?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskListParams {
  status?: 'completed' | 'pending' | 'all';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  sort_by?: 'created_at' | 'due_date' | 'priority' | 'title';
  order?: 'asc' | 'desc';
}

export const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const STATUS_OPTIONS = ['all', 'pending', 'completed'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const SORT_OPTIONS = ['created_at', 'due_date', 'priority', 'title'] as const;
export type SortBy = typeof SORT_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];