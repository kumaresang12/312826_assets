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
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  task_type: TaskType;
  step_id: string;
  assignee_id?: string | null;
  description?: string | null;
  due_date?: string | null;
}
export interface TaskUpdate {
  task_type?: TaskType;
  status?: TaskStatus;
  assignee_id?: string | null;
  description?: string | null;
  due_date?: string | null;
}
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
}
export interface ClientTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}
export interface ProjectTaskGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
}
export interface TaskGroupedResponse {
  clients: ClientTaskGroup[];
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
}
export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'task_due_soon', 'mention'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export const REFERENCE_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type ReferenceType = typeof REFERENCE_TYPE_OPTIONS[number];
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  reference_type: ReferenceType | null;
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  pagination: PaginationMeta;
}
export interface Chat {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title: string;
  project_id?: string | null;
}
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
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
export interface ChatMessagePair {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
export interface ChatWithMessages {
  id: string;
  title: string;
  user_id: string;
  project_id: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_due_today: number;
  tasks_overdue: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    Review: number;
    Approval: number;
    'Input Required': number;
  };
  recent_activity: Task[];
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_tool', 'template', 'accelerator', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  step_id?: string;
  assignee_id?: string;
  task_type?: string[];
  status?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  view?: 'flat' | 'grouped';
  page?: number;
  page_size?: number;
}
export interface TaskGroupedParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: string;
  assignee_id?: string;
  clients_per_page?: number;
}