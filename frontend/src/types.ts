export const CLIENT_STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
export type ClientStatus = typeof CLIENT_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];

export const USER_ROLE_OPTIONS = ['admin', 'project_manager', 'team_member', 'client', 'stakeholder'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];

export const TEMPLATE_CATEGORY_OPTIONS = ['project', 'workflow', 'task', 'integration'] as const;
export type TemplateCategory = typeof TEMPLATE_CATEGORY_OPTIONS[number];

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'task', 'template'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'comment_added', 'mention', 'due_date_reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export const NOTIFICATION_REFERENCE_TYPE_OPTIONS = ['task', 'comment', 'project'] as const;
export type NotificationReferenceType = typeof NOTIFICATION_REFERENCE_TYPE_OPTIONS[number];

export const ACTIVITY_ACTION_TYPE_OPTIONS = ['created', 'updated', 'status_changed', 'assigned', 'commented', 'attachment_added', 'completed'] as const;
export type ActivityActionType = typeof ACTIVITY_ACTION_TYPE_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Client {
  id: string;
  name: string;
  status: ClientStatus;
  logo_url: string | null;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientCreate {
  name: string;
  status?: ClientStatus;
  logo_url?: string | null;
}

export interface ClientUpdate {
  name?: string;
  status?: ClientStatus;
  logo_url?: string | null;
}

export interface ClientListResponse {
  data: Client[];
  pagination: PaginationMeta;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: ProjectStatus;
  client_id: string;
  client_name: string;
  owner_id: string | null;
  owner_name: string | null;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  color?: string;
  status?: ProjectStatus;
  client_id: string;
  owner_id?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  color?: string;
  status?: ProjectStatus;
  owner_id?: string | null;
}

export interface ProjectSummary {
  id: string;
  name: string;
  client_name: string;
  color: string;
}

export interface ProjectListResponse {
  data: Project[];
  pagination: PaginationMeta;
}

export interface Step {
  id: string;
  name: string;
  description: string | null;
  project_id: string;
  project_name: string;
  order_index: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface StepCreate {
  name: string;
  description?: string | null;
  project_id: string;
  order_index?: number;
}

export interface StepUpdate {
  name?: string;
  description?: string | null;
  order_index?: number;
}

export interface StepListResponse {
  data: Step[];
  pagination: PaginationMeta;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  task_type: string | null;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  created_by: string;
  created_by_name: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  tags: string[] | null;
  comment_count: number;
  attachment_count: number;
  is_watching: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  task_type?: string | null;
  step_id: string;
  assigned_to?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  tags?: string[] | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  task_type?: string | null;
  assigned_to?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  tags?: string[] | null;
}

export interface TaskAssign {
  assigned_to: string;
}

export interface TaskListResponse {
  data: Task[];
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  assigned_to?: string;
  priority?: TaskPriority;
  view?: 'flat' | 'grouped';
  sort_by?: 'title' | 'status' | 'created_at' | 'updated_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskSummary {
  id: string;
  title: string;
  status: TaskStatus;
}

export interface StepTaskGroup {
  step_id: string;
  step_name: string;
  tasks: TaskSummary[];
}

export interface ProjectTaskGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: StepTaskGroup[];
}

export interface ClientTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}

export interface TaskGroupedResponse {
  total_tasks: number;
  total_clients: number;
  clients: ClientTaskGroup[];
}

export interface TaskWatcher {
  id: string;
  task_id: string;
  user_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  author_id: string;
  author_name: string;
  author_avatar_url: string | null;
  text: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface CommentCreate {
  text: string;
}

export interface CommentUpdate {
  text: string;
}

export interface CommentListResponse {
  data: Comment[];
  pagination: PaginationMeta;
}

export interface Attachment {
  id: string;
  task_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  uploaded_by: string;
  uploaded_by_name: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  task_id: string;
  task_title: string;
  action_type: ActivityActionType;
  actor_id: string;
  actor_name: string;
  metadata: Record<string, unknown> | null;
  timestamp: string;
}

export interface ActivityLogListResponse {
  data: ActivityLog[];
  pagination: PaginationMeta;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  email: string;
  name: string;
  role: UserRole;
  title?: string | null;
  avatar_url?: string | null;
}

export interface UserUpdate {
  name?: string;
  role?: UserRole;
  title?: string | null;
  avatar_url?: string | null;
  is_active?: boolean;
}

export interface UserListResponse {
  data: User[];
  pagination: PaginationMeta;
}

export interface DashboardStats {
  total_tasks: number;
  tasks_pending_review: number;
  tasks_pending_approval: number;
  tasks_input_required: number;
  tasks_completed: number;
  tasks_completed_this_week: number;
  total_projects: number;
  total_clients: number;
  overdue_tasks: number;
}

export interface Template {
  id: string;
  name: string;
  description: string | null;
  category: TemplateCategory;
  icon_url: string | null;
  popularity: number;
  steps_count: number;
  tasks_count: number;
  created_at: string;
}

export interface TemplateApply {
  client_id: string;
  project_name: string;
}

export interface TemplateListResponse {
  data: Template[];
  pagination: PaginationMeta;
}

export interface Favorite {
  id: string;
  user_id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteListResponse {
  data: Favorite[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  title: string;
  user_id: string;
  is_archived: boolean;
  last_message_at: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface ChatCreate {
  title?: string;
}

export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}

export interface ChatListResponse {
  data: Chat[];
  pagination: PaginationMeta;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}

export interface ChatMessageCreate {
  content: string;
}

export interface ChatMessageListResponse {
  data: ChatMessage[];
  pagination: PaginationMeta;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  reference_type: NotificationReferenceType | null;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  data: Notification[];
  pagination: PaginationMeta;
}