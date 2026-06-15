export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_lead', 'team_member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'blocked', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const ASSIGNMENT_ROLE_OPTIONS = ['primary', 'reviewer', 'collaborator'] as const;
export type AssignmentRole = typeof ASSIGNMENT_ROLE_OPTIONS[number];
export const DEPENDENCY_TYPE_OPTIONS = ['blocks', 'blocked_by', 'related_to'] as const;
export type DependencyType = typeof DEPENDENCY_TYPE_OPTIONS[number];
export const ACTIVITY_ACTION_OPTIONS = ['created', 'updated', 'assigned', 'unassigned', 'status_changed', 'comment_added', 'attachment_added', 'watcher_added', 'dependency_added'] as const;
export type ActivityAction = typeof ACTIVITY_ACTION_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'integration', 'plugin', 'service'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_updated', 'comment_added', 'task_completed', 'due_date_reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface UserCreateRequest {
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  avatar_url?: string | null;
  is_active?: boolean;
}
export interface UserUpdateRequest {
  first_name?: string;
  last_name?: string;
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
  is_active?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TeamResponse {
  id: string;
  name: string;
  description: string | null;
  lead_id: string;
  lead: UserResponse;
  member_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamCreateRequest {
  name: string;
  description?: string | null;
  lead_id: string;
}
export interface TeamUpdateRequest {
  name?: string;
  description?: string | null;
  lead_id?: string;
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
  user: UserResponse;
  joined_at: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
}
export interface TeamMemberAddRequest {
  user_id: string;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  owner: UserResponse;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  owner_id: string;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  owner_id?: string;
  status?: ProjectStatus;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  meta: PaginationMeta;
}
export interface ProjectListParams {
  status?: ProjectStatus;
  owner_id?: string;
  search?: string;
  sort_by?: 'name' | 'created_at' | 'start_date' | 'end_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  project_id: string;
  project: ProjectResponse;
  created_by_id: string;
  created_by: UserResponse;
  assignee_id: string | null;
  assignee: UserResponse | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  comment_count: number;
  attachment_count: number;
  created_at: string;
  updated_at: string;
}
export interface TaskDetailResponse extends TaskResponse {
  assignments: TaskAssignmentResponse[];
  comments: TaskCommentResponse[];
  attachments: TaskAttachmentResponse[];
  watchers: TaskWatcherResponse[];
  dependencies: TaskDependencyResponse[];
}
export interface TaskCreateRequest {
  title: string;
  description?: string | null;
  project_id: string;
  created_by_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number | null;
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string | null;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
}
export interface TaskListResponse {
  items: TaskResponse[];
  meta: PaginationMeta;
}
export interface TaskListParams {
  project_id?: string;
  assignee_id?: string;
  created_by_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  is_overdue?: boolean;
  due_date_from?: string;
  due_date_to?: string;
  sort_by?: 'created_at' | 'due_date' | 'priority' | 'title' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskAssignmentResponse {
  id: string;
  task_id: string;
  user_id: string;
  user: UserResponse;
  assigned_by_id: string;
  assigned_by: UserResponse;
  role: AssignmentRole;
  assigned_at: string;
}
export interface TaskAssignmentCreateRequest {
  user_id: string;
  assigned_by_id: string;
  role?: AssignmentRole;
}
export interface TaskAssignmentListResponse {
  items: TaskAssignmentResponse[];
}
export interface TaskCommentResponse {
  id: string;
  task_id: string;
  author_id: string;
  author: UserResponse;
  content: string;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCommentCreateRequest {
  content: string;
  author_id: string;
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
  file_url: string;
  file_size: number;
  file_type: string | null;
  uploaded_by_id: string;
  uploaded_by: UserResponse;
  uploaded_at: string;
}
export interface TaskAttachmentCreateRequest {
  file_name: string;
  file_url: string;
  file_size: number;
  file_type?: string | null;
  uploaded_by_id: string;
}
export interface TaskAttachmentListResponse {
  items: TaskAttachmentResponse[];
}
export interface TaskWatcherResponse {
  id: string;
  task_id: string;
  user_id: string;
  user: UserResponse;
  watching_since: string;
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
  depends_on_task: TaskResponse;
  dependency_type: DependencyType;
  created_at: string;
}
export interface TaskDependencyCreateRequest {
  depends_on_task_id: string;
  dependency_type: DependencyType;
}
export interface TaskDependencyListResponse {
  items: TaskDependencyResponse[];
}
export interface TaskActivityResponse {
  id: string;
  task_id: string;
  user_id: string;
  user: UserResponse;
  action: ActivityAction;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}
export interface TaskActivityListResponse {
  items: TaskActivityResponse[];
  meta: PaginationMeta;
}
export interface WorklistSummary {
  total_tasks: number;
  overdue_count: number;
  due_today_count: number;
  high_priority_count: number;
}
export interface WorklistResponse {
  items: TaskResponse[];
  meta: PaginationMeta;
  summary: WorklistSummary;
}
export interface WorklistParams {
  user_id?: string;
  team_id?: string;
  project_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  is_overdue?: boolean;
  sort_by?: 'due_date' | 'priority' | 'created_at' | 'assignee';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TasksByStatus {
  todo: number;
  in_progress: number;
  in_review: number;
  blocked: number;
  completed: number;
  cancelled: number;
}
export interface TasksByPriority {
  low: number;
  medium: number;
  high: number;
  urgent: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: TasksByStatus;
  tasks_by_priority: TasksByPriority;
  overdue_count: number;
  due_this_week: number;
  completion_rate: number;
  recent_activity: TaskActivityResponse[];
}
export interface DashboardStatsParams {
  user_id?: string;
  team_id?: string;
  project_id?: string;
}
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  icon_url: string | null;
  is_featured: boolean;
  tags: string[];
  downloads: number;
  rating: number;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemCreateRequest {
  name: string;
  category: MarketplaceCategory;
  description: string;
  icon_url?: string | null;
  is_featured?: boolean;
  tags?: string[];
}
export interface MarketplaceItemUpdateRequest {
  name?: string;
  category?: MarketplaceCategory;
  description?: string;
  icon_url?: string | null;
  is_featured?: boolean;
  tags?: string[];
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  meta: PaginationMeta;
}
export interface MarketplaceItemListParams {
  category?: MarketplaceCategory;
  search?: string;
  is_featured?: boolean;
  sort_by?: 'name' | 'created_at' | 'downloads' | 'rating';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface NotificationResponse {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  task_id: string | null;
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
export interface TestEmailRequest {
  to_email: string;
  subject: string;
  body?: string;
}