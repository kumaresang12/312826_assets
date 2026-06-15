export const TASK_TYPE_OPTIONS = ['REVIEW', 'APPROVAL', 'INPUT_REQUIRED'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CLOSED'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['AI_STARTER', 'TEMPLATE', 'TOOL', 'INTEGRATION'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_ITEM_TYPE_OPTIONS = ['PROJECT', 'CHAT', 'MARKETPLACE_ITEM'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];
export const AGENT_TYPE_OPTIONS = ['AUTO', 'REINVENT', 'ANALYZE', 'CUSTOM'] as const;
export type AgentType = typeof AGENT_TYPE_OPTIONS[number];
export const MESSAGE_ROLE_OPTIONS = ['USER', 'ASSISTANT', 'SYSTEM'] as const;
export type MessageRole = typeof MESSAGE_ROLE_OPTIONS[number];
export const USER_ROLE_OPTIONS = ['ADMIN', 'MANAGER', 'ASSIGNEE', 'VIEWER'] as const;
export type UserRole = typeof USER_ROLE_OPTIONS[number];
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface Task {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string;
  assignee_name: string;
  due_date: string | null;
  completed_at: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  project_id: string;
  step_id: string;
  task_type: TaskType;
  title: string;
  description?: string;
  priority?: TaskPriority;
  assignee_id?: string;
  due_date?: string | null;
}
export interface TaskUpdate {
  task_type?: TaskType;
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  priority?: TaskPriority;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'status' | 'created_at' | 'due_date';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: 10 | 25 | 50;
  view?: 'flat' | 'grouped';
}
export interface TaskListResponse {
  items: Task[];
  pagination: PaginationMeta;
  summary?: {
    total_tasks: number;
    total_clients: number;
  };
}
export interface AssignmentHistory {
  id: string;
  task_id: string;
  previous_assignee_id: string | null;
  previous_assignee_name: string | null;
  new_assignee_id: string;
  new_assignee_name: string;
  changed_by_id: string;
  changed_by_name: string;
  reason: string | null;
  created_at: string;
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
  description?: string;
}
export interface ClientUpdate {
  name?: string;
  description?: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}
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
export interface ProjectDetail {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  steps: Step[];
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  client_id: string;
  name: string;
  description?: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}
export interface Step {
  id: string;
  project_id: string;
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
  description?: string;
  order_index?: number;
}
export interface StepUpdate {
  name?: string;
  description?: string;
  order_index?: number;
}
export interface StepListResponse {
  items: Step[];
  pagination: PaginationMeta;
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  usage_count: number;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceListResponse {
  items: MarketplaceItem[];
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
  items: Favorite[];
  pagination: PaginationMeta;
}
export interface Chat {
  id: string;
  user_id: string;
  project_id: string | null;
  project_name: string | null;
  title: string;
  agent_type: AgentType;
  is_archived: boolean;
  last_message_at: string | null;
  message_count: number;
  created_at: string;
  updated_at: string;
}
export interface ChatDetail {
  id: string;
  user_id: string;
  project_id: string | null;
  project_name: string | null;
  title: string;
  agent_type: AgentType;
  is_archived: boolean;
  messages: Message[];
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  project_id?: string | null;
  title?: string;
  agent_type?: AgentType;
}
export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: PaginationMeta;
}
export interface Message {
  id: string;
  chat_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}
export interface MessageCreate {
  content: string;
}
export interface DashboardStats {
  total_tasks: number;
  open_tasks: number;
  in_progress_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  recent_chats: Chat[];
}
export interface User {
  id: string;
  email: string;
  full_name: string;
  job_title: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
}