export const STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SORT_BY_OPTIONS = ['due_date', 'created_at', 'priority', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export interface WorkItemResponse {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  due_date: string | null;
  is_overdue: boolean;
  category_id: string | null;
  category: CategoryResponse | null;
  created_at: string;
  updated_at: string;
}
export interface WorkItemCreate {
  title: string;
  description?: string | null;
  status?: Status;
  priority?: Priority;
  due_date?: string | null;
  category_id?: string | null;
}
export interface WorkItemUpdate {
  title?: string;
  description?: string | null;
  status?: Status;
  priority?: Priority;
  due_date?: string | null;
  category_id?: string | null;
}
export interface WorkItemStatusUpdate {
  status: Status;
}
export interface WorkItemListParams {
  search?: string;
  status?: string[];
  priority?: string[];
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: SortBy;
  sort_order?: SortOrder;
  page?: number;
  page_size?: number;
}
export interface WorkItemListResponse {
  items: WorkItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface WorkItemStatsResponse {
  total: number;
  by_status: {
    pending: number;
    in_progress: number;
    completed: number;
    on_hold: number;
  };
  by_priority: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  overdue_count: number;
}
export interface CategoryResponse {
  id: string;
  name: string;
  color: string;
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