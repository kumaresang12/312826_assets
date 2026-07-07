export const STATUS_OPTIONS = ['pending', 'in_progress', 'on_hold', 'completed', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const SORT_BY_OPTIONS = ['due_date', 'priority', 'created_at', 'status', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export interface WorkItemResponse {
  id: string;
  item_number: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  due_date: string | null;
  category_id: string | null;
  category_name: string | null;
  assigned_to: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkItemDetailResponse {
  id: string;
  item_number: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  due_date: string | null;
  category_id: string | null;
  category_name: string | null;
  assigned_to: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
  status_history: StatusHistoryResponse[];
}

export interface WorkItemListResponse {
  items: WorkItemResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface WorkItemSummaryResponse {
  total: number;
  pending: number;
  in_progress: number;
  on_hold: number;
  completed: number;
  cancelled: number;
  overdue: number;
}

export interface WorkItemCreateRequest {
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  due_date: string | null;
  category_id: string | null;
  assigned_to: string | null;
}

export interface WorkItemUpdateRequest {
  title?: string;
  description?: string | null;
  status?: Status;
  priority?: Priority;
  due_date?: string | null;
  category_id?: string | null;
  assigned_to?: string | null;
}

export interface StatusUpdateRequest {
  status: Status;
  comment: string | null;
}

export interface StatusHistoryResponse {
  id: string;
  work_item_id: string;
  previous_status: Status | null;
  new_status: Status;
  comment: string | null;
  changed_at: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  description: string | null;
  color_code: string;
  work_item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryCreateRequest {
  name: string;
  description: string | null;
  color_code: string;
}

export interface CategoryUpdateRequest {
  name?: string;
  description?: string | null;
  color_code?: string;
}

export interface WorkItemListParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  category_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}