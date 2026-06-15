export const STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'on_hold', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'manager', 'member'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'commented', 'completed'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'due_date', 'priority', 'status', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export const GROUP_BY_OPTIONS = ['day', 'week', 'month'] as const;
export type GroupBy = typeof GROUP_BY_OPTIONS[number];
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}
export interface UserSummary {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string;
}
export interface CategorySummary {
  id: string;
  name: string;
  color: string;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  due_date: string;
  assignee_id: string;
  assignee: UserSummary;
  category_id: string;
  category: CategorySummary;
  estimated_hours: number;
  actual_hours: number;
  tags: string[];
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskCreateRequest {
  title: string;
  description?: string;
  priority?: Priority;
  status?: Status;
  due_date?: string;
  assignee_id?: string;
  category_id?: string;
  estimated_hours?: number;
  tags?: string[];
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  priority?: Priority;
  status?: Status;
  due_date?: string;
  assignee_id?: string;
  category_id?: string;
  estimated_hours?: number;
  actual_hours?: number;
  tags?: string[];
}
export interface TaskStatusUpdateRequest {
  status: Status;
}
export interface TaskAssignRequest {
  assignee_id: string;
}
export interface BulkAssignRequest {
  task_ids: string[];
  assignee_id: string;
}
export interface BulkStatusUpdateRequest {
  task_ids: string[];
  status: Status;
}
export interface BulkOperationResponse {
  updated_count: number;
  failed_ids: string[];
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  role: Role;
  is_active: boolean;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface UserListResponse {
  items: UserResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserCreateRequest {
  email: string;
  full_name: string;
  avatar_url?: string;
  role?: Role;
  is_active?: boolean;
}
export interface UserUpdateRequest {
  email?: string;
  full_name?: string;
  avatar_url?: string;
  role?: Role;
  is_active?: boolean;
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
export interface CategoryListResponse {
  items: CategoryResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CategoryCreateRequest {
  name: string;
  color?: string;
  description?: string;
}
export interface CategoryUpdateRequest {
  name?: string;
  color?: string;
  description?: string;
}
export interface CommentResponse {
  id: string;
  task_id: string;
  user_id: string;
  user: UserSummary;
  content: string;
  created_at: string;
}
export interface CommentListResponse {
  items: CommentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface CommentCreateRequest {
  task_id: string;
  user_id: string;
  content: string;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
  completion_rate: number;
  avg_completion_time_hours: number;
}
export interface ActivityItem {
  id: string;
  action: Action;
  task_id: string;
  task_title: string;
  user: UserSummary;
  details: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: ActivityItem[];
}
export interface UserWorkload {
  user: UserSummary;
  total_tasks: number;
  pending: number;
  in_progress: number;
  completed: number;
  overdue: number;
  estimated_hours: number;
}
export interface WorkloadReportResponse {
  user_workloads: UserWorkload[];
  total_assigned: number;
  total_unassigned: number;
}
export interface CompletionDataPoint {
  period: string;
  created: number;
  completed: number;
}
export interface CompletionReportResponse {
  data_points: CompletionDataPoint[];
  total_created: number;
  total_completed: number;
}
export interface TaskListParams {
  search?: string;
  status?: string[];
  priority?: string[];
  assignee_id?: string;
  category_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  is_overdue?: boolean;
  sort_by?: SortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface UserListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface CategoryListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface CommentListParams {
  task_id: string;
  page?: number;
  page_size?: number;
}