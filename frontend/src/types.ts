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
  project_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientCreate {
  name: string;
  description?: string | null;
}

export interface ClientUpdate {
  name?: string;
  description?: string | null;
}

export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
}

export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}

export interface Step {
  id: string;
  name: string;
  description: string | null;
  project_id: string;
  project_name: string;
  task_count: number;
  order_index: number;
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
  items: Step[];
  pagination: PaginationMeta;
}

export const TASK_STATUS_OPTIONS = ['review', 'approval', 'input_required', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Task {
  id: string;
  name: string;
  description: string | null;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  name: string;
  description?: string | null;
  status?: TaskStatus;
  step_id: string;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskUpdate {
  name?: string;
  description?: string | null;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
}

export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}

export interface TaskInGroup {
  id: string;
  name: string;
  step_name: string;
  status: TaskStatus;
}

export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: TaskInGroup[];
}

export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
}

export interface BulkTaskIds {
  task_ids: string[];
}

export interface BulkOperationResult {
  success_count: number;
  failed_count: number;
  failed_ids: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  title: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}

export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatCreate {
  title?: string;
  project_id?: string | null;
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

export interface ChatWithMessages {
  id: string;
  title: string;
  project_id: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
}

export interface ChatMessageCreate {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}

export const FAVORITE_TYPE_OPTIONS = ['project', 'chat', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];

export interface Favorite {
  id: string;
  type: FavoriteType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteCreate {
  type: FavoriteType;
  item_id: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: PaginationMeta;
}

export const MARKETPLACE_CATEGORY_OPTIONS = ['agent', 'template', 'tool', 'starter'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_created', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  timestamp: string;
}

export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: {
    review: number;
    approval: number;
    input_required: number;
    completed: number;
  };
  total_projects: number;
  total_clients: number;
  recent_activity: ActivityItem[];
}

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
  unread_count: number;
  pagination: PaginationMeta;
}

export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  step_id?: string;
  status?: TaskStatus;
  assignee_id?: string;
  view?: 'flat' | 'grouped';
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface GroupedTasksParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  status?: TaskStatus;
  clients_per_page?: number;
}