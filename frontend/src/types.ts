export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const STEP_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed'] as const;
export type StepStatus = typeof STEP_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];
export const CHAT_MODE_OPTIONS = ['auto', 'manual'] as const;
export type ChatMode = typeof CHAT_MODE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];
export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_user_id: string;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}
export interface ProjectTaskGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}
export interface ClientTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}
export interface GroupedWorklistResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
}
export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}
export interface FilterOption {
  id: string;
  name: string;
  client_id?: string;
}
export interface FilterOptionsResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: PaginationMeta;
}
export interface ClientCreateRequest {
  name: string;
  description?: string;
  industry?: string;
  logo_url?: string;
}
export interface ClientUpdateRequest {
  name?: string;
  description?: string;
  industry?: string;
  logo_url?: string;
  is_active?: boolean;
}
export interface Step {
  id: string;
  journey_id: string;
  name: string;
  description: string | null;
  order_index: number;
  status: StepStatus;
  created_at: string;
  updated_at: string;
}
export interface Journey {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  order_index: number;
  steps: Step[];
  created_at: string;
  updated_at: string;
}
export interface Project {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectDetailResponse extends Project {
  journeys: Journey[];
}
export interface ProjectListResponse {
  items: Project[];
  pagination: PaginationMeta;
}
export interface ProjectCreateRequest {
  client_id: string;
  name: string;
  description?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type: {
    review: number;
    approval: number;
    input_required: number;
  };
  completion_rate: number;
}
export interface Activity {
  id: string;
  activity_type: ActivityType;
  description: string;
  project_id: string | null;
  project_name: string | null;
  user_id: string;
  user_name: string;
  created_at: string;
}
export interface ActivityListResponse {
  items: Activity[];
}
export interface MarketplaceItem {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  created_at: string;
}
export interface MarketplaceItemDetailResponse extends MarketplaceItem {
  full_description: string;
  features: string[];
  requirements: string[];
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
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}
export interface ChatDetailResponse extends Chat {
  messages: ChatMessage[];
}
export interface ChatListResponse {
  items: Chat[];
}
export interface ChatCreateRequest {
  title: string;
  project_id?: string;
}
export interface ChatMessageRequest {
  content: string;
  agent?: string;
  mode?: ChatMode;
}
export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}
export interface User {
  id: string;
  email: string;
  full_name: string;
  job_title: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}
export interface UserUpdateRequest {
  full_name?: string;
  job_title?: string;
  avatar_url?: string;
}
export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  link_url: string | null;
  created_at: string;
}
export interface NotificationListResponse {
  items: Notification[];
  unread_count: number;
}
export interface WorklistTaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}
export interface GroupedWorklistParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  clients_per_page?: number;
}
export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  is_favorite?: boolean;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface MarketplaceItemListParams {
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: 'name' | 'popularity' | 'created_at';
  page?: number;
  page_size?: number;
}
export interface ChatListParams {
  project_id?: string;
  is_archived?: boolean;
  limit?: number;
}
export interface NotificationListParams {
  unread_only?: boolean;
  limit?: number;
}