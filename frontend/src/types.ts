export const STATUS_OPTIONS = ['created', 'backlog', 'in_progress', 'in_review', 'blocked', 'completed', 'archived', 'cancelled'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['admin', 'manager', 'member'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ACTION_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'deleted'] as const;
export type Action = typeof ACTION_OPTIONS[number];
export interface TaskCreate {
  title: string;
  description?: string;
  priority?: Priority;
  assignee_id?: string | null;
  deadline?: string | null;
  tags?: string[];
  effort_hours?: number | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  priority?: Priority;
  assignee_id?: string | null;
  deadline?: string | null;
  tags?: string[];
  effort_hours?: number | null;
}
export interface TaskTransition {
  new_status: Status;
  comment?: string | null;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  assignee_id: string | null;
  assignee_name: string | null;
  deadline: string | null;
  tags: string[];
  effort_hours: number | null;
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
export interface TaskListParams {
  search?: string;
  status?: Status;
  priority?: Priority;
  assignee_id?: string;
  tag?: string;
  is_overdue?: boolean;
  sort_by?: 'created_at' | 'deadline' | 'priority' | 'title';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskHistoryEntry {
  id: string;
  task_id: string;
  action: Action;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by_id: string | null;
  changed_by_name: string | null;
  comment: string | null;
  created_at: string;
}
export interface TaskHistoryListResponse {
  items: TaskHistoryEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface UserCreate {
  email: string;
  full_name: string;
  role?: Role;
  is_active?: boolean;
}
export interface UserUpdate {
  full_name?: string;
  role?: Role;
  is_active?: boolean;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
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
export interface UserListParams {
  search?: string;
  is_active?: boolean;
  role?: Role;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: Record<string, number>;
  tasks_by_priority: Record<string, number>;
  overdue_tasks: number;
  tasks_due_this_week: number;
  total_users: number;
  active_users: number;
}
export interface RecentActivityItem {
  id: string;
  action: string;
  task_id: string | null;
  task_title: string | null;
  user_name: string | null;
  description: string;
  created_at: string;
}
export interface RecentActivityResponse {
  items: RecentActivityItem[];
}