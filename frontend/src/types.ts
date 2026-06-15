export const STATUS_OPTIONS = ['TO_DO', 'IN_PROGRESS', 'DONE'] as const;
export type Status = typeof STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'priority', 'status', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];

export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];

export const AUDIT_ACTION_OPTIONS = ['CREATED', 'UPDATED', 'DELETED', 'STATUS_CHANGED', 'ASSIGNED', 'UNASSIGNED'] as const;
export type AuditAction = typeof AUDIT_ACTION_OPTIONS[number];

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreateRequest {
  name: string;
  email: string;
  avatar_url?: string | null;
  is_active?: boolean;
}

export interface TeamMemberUpdateRequest {
  name?: string;
  email?: string;
  avatar_url?: string | null;
  is_active?: boolean;
}

export interface TeamMemberListParams {
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  assignee_id: string | null;
  assignee: TeamMemberResponse | null;
  created_by: string;
  creator: TeamMemberResponse | null;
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

export interface BulkStatusUpdateResponse {
  updated_count: number;
  failed_count: number;
  failures: Array<{ task_id: string; reason: string }>;
}

export interface AuditLogEntry {
  id: string;
  task_id: string;
  action: AuditAction;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_at: string;
}

export interface AuditLogListParams {
  page?: number;
  page_size?: number;
}

export interface AuditLogListResponse {
  items: AuditLogEntry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TasksByStatus {
  TO_DO: number;
  IN_PROGRESS: number;
  DONE: number;
}

export interface TasksByPriority {
  HIGH: number;
  MEDIUM: number;
  LOW: number;
}

export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: TasksByStatus;
  tasks_by_priority: TasksByPriority;
  unassigned_tasks: number;
  tasks_completed_today: number;
  tasks_created_today: number;
  recent_activity: AuditLogEntry[];
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}