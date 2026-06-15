export interface PaginationMeta {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}
export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_lead', 'team_member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export interface UserCreate {
  email: string;
  full_name: string;
  avatar_url?: string | null;
  role: UserRole;
  is_active?: boolean;
}
export interface UserUpdate {
  full_name?: string;
  avatar_url?: string | null;
  role?: UserRole;
  is_active?: boolean;
}
export interface UserListResponse {
  items: User[];
  meta: PaginationMeta;
}
export interface UserListParams {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  page?: number;
  page_size?: number;
}
export interface Team {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  lead: User;
  member_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamCreate {
  name: string;
  description?: string | null;
  lead_id?: string | null;
}
export interface TeamUpdate {
  name?: string;
  description?: string | null;
  lead_id?: string | null;
}
export interface TeamListResponse {
  items: Team[];
  meta: PaginationMeta;
}
export interface TeamListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  user: User;
  joined_at: string;
}
export interface TeamMemberAdd {
  user_id: string;
}
export interface TeamMemberListResponse {
  items: TeamMember[];
}
export const PROJECT_STATUS_OPTIONS = ['planning', 'active', 'on_hold', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  owner_id: string;
  owner: User;
  start_date: string | null;
  end_date: string | null;
  task_count: number;
  completed_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id: string;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
  owner_id?: string;
  start_date?: string | null;
  end_date?: string | null;
}
export interface ProjectListResponse {
  items: Project[];
  meta: PaginationMeta;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  owner_id?: string;
  page?: number;
  page_size?: number;
}
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'blocked', 'completed', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TASK_SORT_OPTIONS = ['created_at', 'due_date', 'priority', 'status', 'title'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface Task {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  project_id: string | null;
  project: Project;
  created_by_id: string;
  created_by: User;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  is_overdue: boolean;
  assignees: User[];
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface TaskDetail extends Task {
  watchers: User[];
  dependencies: TaskDependency[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
}
export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  created_by_id: string;
  due_date?: string | null;
  estimated_hours?: number | null;
  assignee_ids?: string[];
  tags?: string[];
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  tags?: string[];
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface TaskListResponse {
  items: Task[];
  meta: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  project_id?: string;
  assignee_id?: string;
  created_by_id?: string;
  due_date_from?: string;
  due_date_to?: string;
  is_overdue?: boolean;
  sort_by?: TaskSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TaskAssignment {
  id: string;
  task_id: string;
  user_id: string;
  user: User;
  assigned_by_id: string;
  assigned_by: User;
  assigned_at: string;
}
export interface TaskAssignmentCreate {
  user_id: string;
  assigned_by_id: string;
}
export interface TaskAssignmentListResponse {
  items: TaskAssignment[];
}
export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  user: User;
  content: string;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCommentCreate {
  user_id: string;
  content: string;
}
export interface TaskCommentUpdate {
  content: string;
}
export interface TaskCommentListResponse {
  items: TaskComment[];
  meta: PaginationMeta;
}
export interface TaskAttachment {
  id: string;
  task_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  uploaded_by_id: string;
  uploaded_by: User;
  created_at: string;
}
export interface TaskAttachmentCreate {
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  uploaded_by_id: string;
}
export interface TaskAttachmentListResponse {
  items: TaskAttachment[];
}
export interface TaskWatcher {
  id: string;
  task_id: string;
  user_id: string;
  user: User;
  created_at: string;
}
export interface TaskWatcherAdd {
  user_id: string;
}
export interface TaskWatcherListResponse {
  items: TaskWatcher[];
}
export const DEPENDENCY_TYPE_OPTIONS = ['blocks', 'blocked_by', 'relates_to'] as const;
export type DependencyType = typeof DEPENDENCY_TYPE_OPTIONS[number];
export interface TaskDependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
  depends_on_task: Task;
  dependency_type: DependencyType;
  created_at: string;
}
export interface TaskDependencyAdd {
  depends_on_task_id: string;
  dependency_type: DependencyType;
}
export interface TaskDependencyListResponse {
  items: TaskDependency[];
}
export const ACTIVITY_ACTION_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'unassigned', 'comment_added', 'attachment_added', 'attachment_removed', 'watcher_added', 'watcher_removed', 'dependency_added', 'dependency_removed'] as const;
export type ActivityAction = typeof ACTIVITY_ACTION_OPTIONS[number];
export interface ActivityLog {
  id: string;
  task_id: string;
  user_id: string;
  user: User;
  action: ActivityAction;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}
export interface ActivityLogListResponse {
  items: ActivityLog[];
  meta: PaginationMeta;
}
export interface WorklistSummary {
  total_tasks: number;
  overdue_count: number;
  due_today_count: number;
  due_this_week_count: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
}
export interface WorklistResponse {
  items: Task[];
  meta: PaginationMeta;
  summary: WorklistSummary;
}
export interface WorklistParams {
  user_id?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  is_overdue?: boolean;
  sort_by?: string;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface DashboardStats {
  total_tasks: number;
  tasks_completed_today: number;
  tasks_completed_this_week: number;
  overdue_tasks: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
  tasks_by_status: Record<string, number>;
  tasks_by_priority: Record<string, number>;
  recent_activity: ActivityLog[];
  my_tasks_count: number;
  unread_notifications: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_updated', 'comment_added', 'due_date_reminder', 'mention'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface Notification {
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
  items: Notification[];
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
export const DIGEST_FREQUENCY_OPTIONS = ['immediate', 'daily', 'weekly', 'none'] as const;
export type DigestFrequency = typeof DIGEST_FREQUENCY_OPTIONS[number];
export interface EmailSettings {
  id: string;
  user_id: string;
  notify_on_assignment: boolean;
  notify_on_status_change: boolean;
  notify_on_comment: boolean;
  notify_on_mention: boolean;
  notify_on_due_date: boolean;
  due_date_reminder_days: number;
  digest_frequency: DigestFrequency;
  created_at: string;
  updated_at: string;
}
export interface EmailSettingsUpdate {
  user_id: string;
  notify_on_assignment?: boolean;
  notify_on_status_change?: boolean;
  notify_on_comment?: boolean;
  notify_on_mention?: boolean;
  notify_on_due_date?: boolean;
  due_date_reminder_days?: number;
  digest_frequency?: DigestFrequency;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['template', 'integration', 'plugin', 'service'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const MARKETPLACE_SORT_OPTIONS = ['name', 'created_at', 'rating', 'downloads'] as const;
export type MarketplaceSortBy = typeof MARKETPLACE_SORT_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  author: string;
  version: string;
  rating: number;
  download_count: number;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  meta: PaginationMeta;
}
export interface MarketplaceItemListParams {
  search?: string;
  category?: MarketplaceCategory;
  is_featured?: boolean;
  sort_by?: MarketplaceSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}