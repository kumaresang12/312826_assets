export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TaskRequest {
  title: string;
  description?: string;
  category_id?: string | null;
  priority?: Priority;
  due_date?: string | null;
  status?: Status;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string;
  category_id: string | null;
  category_name: string | null;
  priority: Priority;
  due_date: string | null;
  status: Status;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryRequest {
  name: string;
  color?: string;
  description?: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  description: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProfileRequest {
  name: string;
  email?: string;
  timezone?: string;
  theme?: Theme;
  notifications_enabled?: boolean;
}

export interface ProfileResponse {
  id: string;
  name: string;
  email: string;
  timezone: string;
  theme: Theme;
  notifications_enabled: boolean;
  total_tasks: number;
  completed_tasks: number;
  created_at: string;
  updated_at: string;
}

export interface StatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  completion_rate: number;
  category_breakdown: Array<{
    category_name: string;
    task_count: number;
  }>;
}

export interface TaskListParams {
  status?: Status;
  category_id?: string;
  priority?: Priority;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}

export interface TaskListResponse {
  tasks: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
}

export const STATUS_OPTIONS = ['pending', 'completed', 'archived'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'auto'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export const SORT_BY_OPTIONS = ['title', 'due_date', 'priority', 'created_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export type CreateTaskRequest = Omit<TaskRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateTaskRequest = Omit<TaskRequest, 'id' | 'created_at' | 'updated_at'>;
export type CreateCategoryRequest = Omit<CategoryRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateCategoryRequest = Omit<CategoryRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateProfileRequest = Omit<ProfileRequest, 'id' | 'created_at' | 'updated_at'>;