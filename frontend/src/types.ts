export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'pending' | 'completed';
  assigned_to_user_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorklistTaskStatusUpdate {
  status: 'pending' | 'completed';
}
export interface WorklistTaskListResponse {
  tasks: WorklistTask[];
  pagination: PaginationMeta;
}
export interface WorklistGroupedResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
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
  tasks: WorklistTask[];
}
export interface WorklistFilterOptions {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string; client_id: string }[];
  task_types: ('Review' | 'Approval' | 'Input Required')[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  logo_url: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientCreate {
  name: string;
  description?: string;
  industry?: string;
  logo_url?: string;
}
export interface ClientUpdate {
  name?: string;
  description?: string;
  industry?: string;
  logo_url?: string;
}
export interface ClientListResponse {
  clients: Client[];
  pagination: PaginationMeta;
}
export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  is_favorite: boolean;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: 'active' | 'completed' | 'on_hold' | 'archived';
  is_favorite: boolean;
  steps: Step[];
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description?: string;
  client_id: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
}
export interface ProjectUpdate {
  name?: string;
  description?: string;
  status?: 'active' | 'completed' | 'on_hold' | 'archived';
}
export interface ProjectListResponse {
  projects: Project[];
  pagination: PaginationMeta;
}
export interface Step {
  id: string;
  name: string;
  project_id: string;
  order_index: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface DashboardSummary {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  active_projects: number;
  total_clients: number;
  recent_activity_count: number;
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: 'ai_starter' | 'template' | 'accelerator' | 'integration';
  icon_url: string | null;
  features: string[];
  popularity_score: number;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}
export interface Chat {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  user_id: string;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatDetail {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  user_id: string;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
export interface ChatCreate {
  title?: string;
  project_id?: string;
}
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: 'user' | 'assistant';
  content: string;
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
  chats: Chat[];
  pagination: PaginationMeta;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'accelerator', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface WorklistTasksParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  view?: string;
}