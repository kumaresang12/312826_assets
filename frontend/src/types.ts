export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface UserCreateRequest {
  email: string;
  password: string;
  name: string;
}
export interface UserUpdateRequest {
  name?: string;
  email?: string;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
}
export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const STATUS_OPTIONS = ['all', 'active', 'completed'] as const;
export type StatusFilter = typeof STATUS_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'due_date', 'priority', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface TaskCreateRequest {
  title: string;
  description?: string;
  due_date?: string | null;
  priority?: Priority;
  category_id?: string | null;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  due_date?: string | null;
  priority?: Priority;
  completed?: boolean;
  category_id?: string | null;
}
export interface CategoryResponse {
  id: string;
  user_id: string;
  name: string;
  color: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TaskResponse {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  completed: boolean;
  due_date: string | null;
  priority: Priority;
  category_id: string | null;
  category: CategoryResponse | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
export interface TaskStatsResponse {
  total_tasks: number;
  completed_tasks: number;
  active_tasks: number;
  overdue_tasks: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
  by_priority: {
    low: number;
    medium: number;
    high: number;
  };
}
export interface TaskListParams {
  status?: string;
  priority?: string;
  search?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  limit?: number;
}
export interface CategoryCreateRequest {
  name: string;
  color?: string;
}
export interface CategoryUpdateRequest {
  name?: string;
  color?: string;
}