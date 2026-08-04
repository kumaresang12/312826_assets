export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TaskRequest {
  title: string;
  description?: string | null;
  priority?: Priority;
  due_date?: string | null;
  category_id?: string | null;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  priority: Priority;
  due_date: string | null;
  category_id: string | null;
  category_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryRequest {
  name: string;
  color?: string | null;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface TaskListParams {
  status?: TaskStatus;
  priority?: Priority;
  category_id?: string;
  search?: string;
  sort_by?: TaskSortBy;
  order?: SortOrder;
}

export const TASK_STATUS_OPTIONS = ['pending', 'completed', 'all'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const TASK_SORT_BY_OPTIONS = ['title', 'priority', 'due_date', 'created_at'] as const;
export type TaskSortBy = typeof TASK_SORT_BY_OPTIONS[number];

export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];