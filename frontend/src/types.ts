export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string | null;
  logo_url?: string | null;
}
export interface ClientUpdate {
  name?: string;
  description?: string | null;
  logo_url?: string | null;
}
export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface Project {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  client_id: string;
  name: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}
export interface Step {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  description: string | null;
  order_index: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface StepCreate {
  project_id: string;
  name: string;
  description?: string | null;
  order_index?: number;
}
export interface StepUpdate {
  name?: string;
  description?: string | null;
  order_index?: number;
}
export interface StepListResponse {
  items: Step[];
  pagination: PaginationMeta;
}
export const TASK_STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface Task {
  id: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  tags: string[];
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  step_id: string;
  title: string;
  status: TaskStatus;
  description?: string | null;
  priority?: TaskPriority;
  due_date?: string | null;
  assignee_id?: string | null;
  tags?: string[];
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  assignee_id?: string | null;
  tags?: string[];
}
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: string;
  assignee_id?: string;
  priority?: string;
  due_date_from?: string;
  due_date_to?: string;
  tag?: string;
  view?: 'flat' | 'grouped';
  page?: number;
  page_size?: number;
  sort_by?: 'title' | 'status' | 'due_date' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
}
export interface TaskGroupedProject {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  is_expanded: boolean;
  tasks: Task[];
}
export interface TaskGroupedClient {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  is_expanded: boolean;
  projects: TaskGroupedProject[];
}
export interface TaskGroupedResponse {
  clients: TaskGroupedClient[];
  total_tasks: number;
  total_clients: number;
}
export interface ActivityItem {
  id: string;
  action: 'created' | 'updated' | 'completed' | 'commented' | 'assigned' | 'status_changed';
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  entity_name: string;
  actor_id: string;
  actor_name: string;
  details: Record<string, unknown> | null;
  created_at: string;
}
export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  user_avatar_url: string | null;
  content: string;
  created_at: string;
}
export interface Attachment {
  id: string;
  task_id: string;
  file_name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  uploaded_by_id: string;
  uploaded_by_name: string;
  created_at: string;
}
export interface TaskDetail extends Task {
  activity: ActivityItem[];
  comments: Comment[];
  attachments: Attachment[];
}
export const USER_ROLE_OPTIONS = ['admin', 'manager', 'member'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  job_title: string | null;
  created_at: string;
}
export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}
export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];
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
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title: string;
  project_id?: string | null;
}
export interface ChatDetail extends Chat {
  messages: ChatMessage[];
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['agent', 'template', 'accelerator'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  tags: string[];
  created_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'chat', 'marketplace_item'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export interface Favorite {
  id: string;
  user_id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}
export interface FavoriteCreate {
  entity_type: FavoriteEntityType;
  entity_id: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: {
    review: number;
    approval: number;
    input_required: number;
    completed: number;
  };
  tasks_overdue: number;
  tasks_due_today: number;
  tasks_due_this_week: number;
  active_projects: number;
  total_clients: number;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'comment_added', 'mention', 'reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  entity_type: 'task' | 'project' | 'chat' | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
  unread_count: number;
}
export interface FilterOptionClient {
  id: string;
  name: string;
}
export interface FilterOptionProject {
  id: string;
  name: string;
  client_id: string;
}
export interface FilterOptions {
  clients: FilterOptionClient[];
  projects: FilterOptionProject[];
  task_types: string[];
  statuses: string[];
}