export const STATUS_OPTIONS = ['TO_DO', 'IN_PROGRESS', 'DONE'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'priority', 'status', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const ACTION_OPTIONS = ['CREATED', 'UPDATED', 'STATUS_CHANGED', 'ASSIGNED', 'UNASSIGNED', 'DELETED'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
}
export interface UserSummary {
  id: string;
  name: string;
  avatar_url: string | null;
}
export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  assignee_id: string | null;
  assignee?: UserSummary;
  created_by: string;
  creator?: UserSummary;
  created_at: string;
  updated_at: string;
  status_updated_at: string | null;
  assigned_at: string | null;
  completed_at: string | null;
}
export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  status?: Status;
  priority?: Priority;
  assignee_id?: string | null;
  created_by: string;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  status?: Status;
  priority?: Priority;
  assignee_id?: string | null;
}
export interface TaskListParams {
  status?: Status;
  priority?: Priority;
  assignee_id?: string;
  created_by?: string;
  search?: string;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface BulkStatusUpdateRequest {
  task_ids: string[];
  status: Status;
}
export interface BulkUpdateResult {
  task_id: string;
  success: boolean;
  error: string | null;
}
export interface BulkStatusUpdateResponse {
  updated_count: number;
  failed_count: number;
  results: BulkUpdateResult[];
}
export interface AuditLogEntry {
  id: string;
  task_id: string;
  action: Action;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_by_user?: UserSummary;
  changed_at: string;
}
export interface AuditLogListResponse {
  items: AuditLogEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserResponse {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  email: string;
  name: string;
  avatar_url?: string | null;
}
export interface UserUpdateRequest {
  name?: string;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface UserListParams {
  search?: string;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: {
    TO_DO: number;
    IN_PROGRESS: number;
    DONE: number;
  };
  tasks_by_priority: {
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  tasks_completed_today: number;
  tasks_created_today: number;
  overdue_tasks: number;
  unassigned_tasks?: number;
}
export interface ActivityItem {
  id: string;
  action: Action;
  task_id: string;
  task_title: string;
  user: UserSummary;
  description: string | null;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}