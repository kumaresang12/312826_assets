export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_lead', 'team_member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'on_hold', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'blocked', 'completed', 'archived'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_updated', 'comment_added', 'mention', 'due_soon', 'overdue'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'integration', 'tool', 'service'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const DEPENDENCY_TYPE_OPTIONS = ['blocks', 'related'] as const;
export type DependencyType = typeof DEPENDENCY_TYPE_OPTIONS[number];
export const DIGEST_FREQUENCY_OPTIONS = ['none', 'daily', 'weekly'] as const;
export type DigestFrequency = typeof DIGEST_FREQUENCY_OPTIONS[number];
export const TASK_ACTIVITY_ACTION_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'unassigned', 'commented', 'attachment_added', 'attachment_removed', 'watcher_added', 'watcher_removed', 'dependency_added', 'dependency_removed'] as const;
export type TaskActivityAction = typeof TASK_ACTIVITY_ACTION_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
}
export interface UserUpdateRequest {
  full_name?: string;
  role?: UserRole;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface UserListResponse {
  items: UserResponse[];
  meta: PaginationMeta;
}
export interface UserListParams {
  role?: UserRole;
  team_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TeamResponse {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  lead_name: string | null;
  member_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamCreateRequest {
  name: string;
  description?: string | null;
  lead_id?: string | null;
}
export interface TeamUpdateRequest {
  name?: string;
  description?: string | null;
  lead_id?: string | null;
}
export interface TeamListResponse {
  items: TeamResponse[];
  meta: PaginationMeta;
}
export interface TeamListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TeamMemberResponse {
  id: string;
  team_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: string;
  joined_at: string;
}
export interface TeamMemberAddRequest {
  user_id: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  owner_id: string | null;
  owner_name: string | null;
  team_id: string | null;
  team_name: string | null;
  start_date: string | null;
  target_date: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id?: string | null;
  team_id?: string | null;
  start_date?: string | null;
  target_date?: string | null;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id?: string | null;
  team_id?: string | null;
  start_date?: string | null;
  target_date?: string | null;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  meta: PaginationMeta;
}
export interface ProjectListParams {
  status?: ProjectStatus;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string | null;
  project_name: string | null;
  team_id: string | null;
  team_name: string | null;
  created_by_id: string;
  created_by_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  estimated_hours: number | null;
  comment_count: number;
  attachment_count: number;
  created_at: string;
  updated_at: string;
}
export interface TaskDetailResponse extends TaskResponse {
  assignments: TaskAssignmentResponse[];
  watchers: TaskWatcherResponse[];
  dependencies: TaskDependencyResponse[];
  dependents: TaskDependencyResponse[];
}
export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  team_id?: string | null;
  created_by_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  team_id?: string | null;
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
}
export interface TaskListResponse {
  items: TaskResponse[];
  meta: PaginationMeta;
}
export interface TaskListParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  project_id?: string;
  team_id?: string;
  created_by_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  is_overdue?: boolean;
  search?: string;
  sort_by?: 'created_at' | 'due_date' | 'priority' | 'title' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskBulkUpdateRequest {
  task_ids: string[];
  status?: TaskStatus | null;
  priority?: TaskPriority | null;
  assignee_id?: string | null;
  due_date?: string | null;
}
export interface TaskBulkUpdateResponse {
  updated_count: number;
  task_ids: string[];
}
export interface TaskBulkDeleteRequest {
  task_ids: string[];
}
export interface TaskBulkDeleteResponse {
  deleted_count: number;
}
export interface TaskAssignmentResponse {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  assigned_by_id: string | null;
  assigned_by_name: string | null;
  assigned_at: string;
}
export interface TaskAssignmentCreateRequest {
  user_id: string;
  assigned_by_id?: string;
}
export interface TaskAssignmentListResponse {
  items: TaskAssignmentResponse[];
}
export interface TaskCommentResponse {
  id: string;
  task_id: string;
  content: string;
  author_id: string;
  author_name: string;
  author_avatar_url: string | null;
  mentions: string[];
  is_edited: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCommentCreateRequest {
  content: string;
  author_id: string;
  mentions?: string[];
}
export interface TaskCommentUpdateRequest {
  content: string;
}
export interface TaskCommentListResponse {
  items: TaskCommentResponse[];
  meta: PaginationMeta;
}
export interface TaskAttachmentResponse {
  id: string;
  task_id: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_by_id: string;
  uploaded_by_name: string;
  download_url: string;
  created_at: string;
}
export interface TaskAttachmentListResponse {
  items: TaskAttachmentResponse[];
}
export interface TaskWatcherResponse {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  added_at: string;
}
export interface TaskWatcherAddRequest {
  user_id: string;
}
export interface TaskWatcherListResponse {
  items: TaskWatcherResponse[];
}
export interface TaskDependencyResponse {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  depends_on_task_title: string;
  depends_on_task_status: string;
  dependency_type: DependencyType;
  created_at: string;
}
export interface TaskDependencyCreateRequest {
  depends_on_task_id: string;
  dependency_type?: DependencyType;
}
export interface TaskDependencyListResponse {
  items: TaskDependencyResponse[];
}
export interface TaskActivityResponse {
  id: string;
  task_id: string;
  actor_id: string;
  actor_name: string;
  action: TaskActivityAction;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}
export interface TaskActivityListResponse {
  items: TaskActivityResponse[];
  meta: PaginationMeta;
}
export interface MyTasksParams {
  user_id: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamWorklistParams {
  status?: TaskStatus;
  assignee_id?: string;
  sort_by?: 'due_date' | 'priority' | 'assignee' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ProjectWorklistParams {
  status?: TaskStatus;
  assignee_id?: string;
  sort_by?: 'due_date' | 'priority' | 'assignee' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: {
    todo: number;
    in_progress: number;
    in_review: number;
    blocked: number;
    completed: number;
  };
  tasks_by_priority: {
    low: number;
    medium: number;
    high: number;
    urgent: number;
  };
  overdue_tasks: number;
  due_this_week: number;
  completed_this_week: number;
  unassigned_tasks: number;
}
export interface DashboardStatsParams {
  user_id?: string;
  team_id?: string;
  project_id?: string;
}
export interface RecentActivityResponse {
  items: TaskActivityResponse[];
}
export interface RecentActivityParams {
  user_id?: string;
  limit?: number;
}
export interface NotificationResponse {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  task_id: string | null;
  task_title: string | null;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: NotificationResponse[];
  meta: PaginationMeta;
  unread_count: number;
}
export interface NotificationListParams {
  user_id: string;
  is_read?: boolean;
  type?: NotificationType;
  page?: number;
  page_size?: number;
}
export interface MarkAllReadRequest {
  user_id: string;
}
export interface MarkAllReadResponse {
  marked_count: number;
}
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_installed: boolean;
  created_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  meta: PaginationMeta;
}
export interface MarketplaceItemListParams {
  category?: MarketplaceCategory;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface EmailSettingsResponse {
  id: string;
  user_id: string;
  notify_on_assignment: boolean;
  notify_on_status_change: boolean;
  notify_on_comment: boolean;
  notify_on_mention: boolean;
  notify_on_due_soon: boolean;
  due_soon_days: number;
  digest_frequency: DigestFrequency;
  updated_at: string;
}
export interface EmailSettingsUpdateRequest {
  user_id: string;
  notify_on_assignment?: boolean;
  notify_on_status_change?: boolean;
  notify_on_comment?: boolean;
  notify_on_mention?: boolean;
  notify_on_due_soon?: boolean;
  due_soon_days?: number;
  digest_frequency?: DigestFrequency;
}
export interface ArchiveTasksResponse {
  archived_count: number;
}