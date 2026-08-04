export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface TodoCreateRequest {
  text: string;
  category_id: string | null;
}

export interface TodoUpdateRequest {
  text?: string;
  completed?: boolean;
  category_id?: string | null;
}

export interface TodoResponse {
  id: string;
  text: string;
  completed: boolean;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  created_at: string;
  updated_at: string;
}

export const COLOR_OPTIONS = ['blue', 'green', 'red', 'yellow', 'purple', 'gray'] as const;
export type Color = typeof COLOR_OPTIONS[number];

export interface CategoryCreateRequest {
  name: string;
  color?: Color;
}

export interface CategoryUpdateRequest {
  name?: string;
  color?: Color;
}

export interface CategoryResponse {
  id: string;
  name: string;
  color: Color;
  todo_count: number;
  created_at: string;
  updated_at: string;
}

export interface StatsResponse {
  total_todos: number;
  completed_todos: number;
  pending_todos: number;
  completion_rate: number;
  categories_with_counts: Array<{
    category_id?: string;
    category_name?: string;
    category_color?: string;
    todo_count?: number;
  }>;
}

export interface TodoListParams {
  category_id?: string;
  completed?: boolean;
  search?: string;
}