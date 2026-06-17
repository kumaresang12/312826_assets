export interface TaskResponse {
  id: string;
  text: string;
  completed: boolean;
  category_id: string | null;
  category_name: string | null;
  category_color: string | null;
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  text: string;
  category_id?: string | null;
  priority?: 'low' | 'medium' | 'high';
  due_date?: string | null;
}
export interface TaskUpdate {
  text?: string;
  completed?: boolean;
  category_id?: string | null;
  priority?: 'low' | 'medium' | 'high';
  due_date?: string | null;
}
export interface TaskStats {
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  overdue_tasks: number;
  tasks_by_priority?: {
    low?: number;
    medium?: number;
    high?: number;
  };
}
export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface CategoryCreate {
  name: string;
  color?: string;
}
export interface CategoryUpdate {
  name?: string;
  color?: string;
}
export interface TaskListParams {
  search?: string;
  completed?: boolean;
  category_id?: string;
  priority?: 'low' | 'medium' | 'high';
  sort_by?: 'created_at' | 'due_date' | 'priority';
  order?: 'asc' | 'desc';
}
export const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];