export interface TaskRequest {
  title: string;
  description: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category_id: string | null;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'completed' | 'archived';
  category_id: string | null;
  category_name: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryRequest {
  name: string;
  description: string | null;
  color: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  color: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface SettingsRequest {
  default_priority?: 'low' | 'medium' | 'high' | 'urgent';
  auto_archive_completed?: boolean;
  archive_after_days?: number;
  notifications_enabled?: boolean;
  theme?: 'light' | 'dark' | 'auto';
}

export interface SettingsResponse {
  id: string;
  default_priority: 'low' | 'medium' | 'high' | 'urgent';
  auto_archive_completed: boolean;
  archive_after_days: number;
  notifications_enabled: boolean;
  theme: 'light' | 'dark' | 'auto';
  updated_at: string;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface TaskListResponse {
  data: TaskResponse[];
  pagination: PaginationResponse;
}

export interface TaskListParams {
  status?: 'pending' | 'completed' | 'archived';
  category_id?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  search?: string;
  sort_by?: 'created_at' | 'due_date' | 'priority' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CategoryListParams {
  search?: string;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const STATUS_OPTIONS = ['pending', 'completed', 'archived'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'auto'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export const SORT_OPTIONS = ['created_at', 'due_date', 'priority', 'title'] as const;
export type SortBy = typeof SORT_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];