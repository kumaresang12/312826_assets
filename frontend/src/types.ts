export const STATUS_OPTIONS = ['DRAFT', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type TaskStatus = typeof STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TaskPriority = typeof PRIORITY_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['ACTIVE', 'ARCHIVED', 'ON_HOLD'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['ADMIN', 'MANAGER', 'MEMBER'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const TASK_ACTION_OPTIONS = ['CREATED', 'UPDATED', 'STATUS_CHANGED', 'ASSIGNED', 'UNASSIGNED', 'COMMENT_ADDED', 'ATTACHMENT_ADDED', 'DELETED'] as const;
export type TaskAction = typeof TASK_ACTION_OPTIONS[number];
export const SORT_BY_OPTIONS = ['created_at', 'updated_at', 'due_date', 'priority', 'title'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export const SORT_ORDER_OPTIONS = ['asc', 'desc'] as const;
export type SortOrder = typeof SORT_ORDER_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}
export interface TaskCreateRequest {
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: 'DRAFT' | 'OPEN';
  project_id?: string;
  assigned_to_id?: string;
  due_date?: string;
  estimated_hours?: number;
  tags?: string[];
  custom_fields?: Record<string, unknown>;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  project_id?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  tags?: string[];
  custom_fields?: Record<string, unknown>;
}
export interface TaskBulkUpdateRequest {
  task_ids: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to_id?: string;
  project_id?: string;
  due_date?: string;
}
export interface TaskAssignRequest {
  user_id: string;
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export interface TaskResponse {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  project_id: string | null;
  project_name: string | null;
  created_by_id: string;
  created_by_name: string;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  tags: string[];
  comment_count: number;
  attachment_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectSummary {
  id: string;
  name: string;
  color: string;
}
export interface UserSummary {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}
export interface TagResponse {
  id: string;
  name: string;
  color: string;
  task_count: number;
  created_at: string;
}
export interface AttachmentResponse {
  id: string;
  task_id: string;
  filename: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  description: string | null;
  download_url: string;
  uploaded_by: UserSummary | null;
  created_at: string;
}
export interface TaskDetailResponse {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  project: ProjectSummary | null;
  created_by: UserSummary | null;
  assigned_to: UserSummary | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  tags: TagResponse[];
  attachments: AttachmentResponse[];
  custom_fields: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
export interface TaskListResponse {
  data: TaskResponse[];
  meta: PaginationMeta;
}
export interface BulkUpdateResponse {
  updated_count: number;
  failed_ids: string[];
  errors: { id: string; error: string }[];
}
export interface CommentCreateRequest {
  content: string;
  mentioned_user_ids?: string[];
}
export interface CommentUpdateRequest {
  content: string;
  mentioned_user_ids?: string[];
}
export interface CommentResponse {
  id: string;
  task_id: string;
  content: string;
  author: UserSummary | null;
  mentioned_users: UserSummary[];
  is_edited: boolean;
  created_at: string;
  updated_at: string;
}
export interface CommentListResponse {
  data: CommentResponse[];
  meta: PaginationMeta;
}
export interface AttachmentListResponse {
  data: AttachmentResponse[];
}
export interface TaskHistoryResponse {
  id: string;
  task_id: string;
  action: TaskAction;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: UserSummary | null;
  created_at: string;
}
export interface TaskHistoryListResponse {
  data: TaskHistoryResponse[];
  meta: PaginationMeta;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  color: string;
  task_count: number;
  open_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  color: string;
  task_count: number;
  open_task_count: number;
  completed_task_count: number;
  overdue_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  data: ProjectResponse[];
  meta: PaginationMeta;
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}
export interface UserListResponse {
  data: UserResponse[];
  meta: PaginationMeta;
}
export interface TagCreateRequest {
  name: string;
  color?: string;
}
export interface TagListResponse {
  data: TagResponse[];
}
export interface TaskViewCreateRequest {
  name: string;
  description?: string;
  filters: Record<string, unknown>;
  sort_by?: string;
  sort_order?: SortOrder;
  is_default?: boolean;
}
export interface TaskViewUpdateRequest {
  name?: string;
  description?: string;
  filters?: Record<string, unknown>;
  sort_by?: string;
  sort_order?: SortOrder;
  is_default?: boolean;
}
export interface TaskViewResponse {
  id: string;
  name: string;
  description: string | null;
  filters: Record<string, unknown>;
  sort_by: string | null;
  sort_order: SortOrder | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskViewListResponse {
  data: TaskViewResponse[];
}
export interface DashboardStatsResponse {
  total_tasks: number;
  open_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
  tasks_by_priority: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    URGENT: number;
  };
  tasks_by_status: {
    DRAFT: number;
    OPEN: number;
    IN_PROGRESS: number;
    COMPLETED: number;
    CANCELLED: number;
  };
  completion_rate: number;
}
export interface ActivityResponse {
  id: string;
  task_id: string;
  task_title: string;
  action: string;
  description: string;
  user: UserSummary | null;
  created_at: string;
}
export interface ActivityListResponse {
  data: ActivityResponse[];
}
export interface TaskListParams {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  assigned_to_id?: string;
  project_id?: string;
  created_by_id?: string;
  tags?: string;
  due_date_from?: string;
  due_date_to?: string;
  search?: string;
  sort_by?: SortBy;
  order?: SortOrder;
}
export interface ProjectListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProjectStatus;
}
export interface UserListParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
}