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
  is_favorite: boolean;
  is_archived: boolean;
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
  is_favorite?: boolean;
  is_archived?: boolean;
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
  items: Step[];
  pagination: PaginationMeta;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface Task {
  id: string;
  task_type: TaskType;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  description: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  task_type: TaskType;
  step_id: string;
  assignee_id?: string | null;
  description?: string | null;
}
export interface TaskUpdate {
  task_type?: TaskType;
  status?: TaskStatus;
  assignee_id?: string | null;
  description?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  assignee_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TaskGroupedStep {
  step_id: string;
  step_name: string;
  tasks: Task[];
}
export interface TaskGroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: TaskGroupedStep[];
}
export interface TaskGroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: TaskGroupedProject[];
}
export interface TaskGroupedResponse {
  clients: TaskGroupedClient[];
  total_tasks: number;
  total_clients: number;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserCreate {
  name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
}
export interface UserUpdate {
  name?: string;
  role?: string;
  avatar_url?: string | null;
}
export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_update', 'mention', 'reminder'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const NOTIFICATION_REF_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type NotificationRefType = typeof NOTIFICATION_REF_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  reference_type: NotificationRefType | null;
  reference_id: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
}
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
export interface Chat {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  is_archived: boolean;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title: string;
  project_id?: string | null;
  initial_message?: string | null;
}
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}
export interface ChatMessageCreate {
  content: string;
}
export interface ChatDetail {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  recent_tasks: Task[];
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}