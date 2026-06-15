export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'on_hold', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];

export const CHAT_MESSAGE_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatMessageRole = typeof CHAT_MESSAGE_ROLE_OPTIONS[number];

export const THEME_OPTIONS = ['light', 'dark', 'auto'] as const;
export type Theme = typeof THEME_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_message'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const NOTIFICATION_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'mention', 'system'] as const;
export type NotificationType = typeof NOTIFICATION_TYPE_OPTIONS[number];

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskStatusUpdateRequest {
  is_completed: boolean;
}

export interface WorklistFiltersResponse {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string; client_id: string }[];
  task_types: TaskType[];
}

export interface WorklistTaskListParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: string;
  status?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
  group_by?: string;
}

export interface GroupedTaskItem {
  id: string;
  step_name: string;
  task_type: TaskType;
  is_completed: boolean;
  assigned_at: string;
}

export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: GroupedTaskItem[];
}

export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}

export interface GroupedWorklistResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  is_active: boolean;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientCreateRequest {
  name: string;
  description?: string | null;
  industry?: string | null;
  is_active?: boolean;
}

export interface ClientUpdateRequest {
  name?: string;
  description?: string | null;
  industry?: string | null;
  is_active?: boolean;
}

export interface ProjectResponse {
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

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreateRequest {
  client_id: string;
  name: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface StepResponse {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  order_index: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface StepListResponse {
  items: StepResponse[];
}

export interface StepCreateRequest {
  name: string;
  description?: string | null;
  order_index?: number;
}

export interface StepUpdateRequest {
  name?: string;
  description?: string | null;
  order_index?: number;
}

export interface ProjectDetailResponse {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  steps: StepResponse[];
  created_at: string;
  updated_at: string;
}

export interface TaskResponse {
  id: string;
  step_id: string;
  step_name: string;
  assignee_id: string;
  assignee_name: string;
  task_type: TaskType;
  description: string | null;
  is_completed: boolean;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskCreateRequest {
  step_id: string;
  assignee_id: string;
  task_type: TaskType;
  description?: string | null;
}

export interface TaskUpdateRequest {
  assignee_id?: string;
  task_type?: TaskType;
  description?: string | null;
  is_completed?: boolean;
}

export interface DashboardSummaryResponse {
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
}

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  entity_name: string;
  occurred_at: string;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  description: string;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  popularity_score: number;
  created_at: string;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  description: string;
  long_description: string | null;
  category: MarketplaceCategory;
  icon_url: string | null;
  is_featured: boolean;
  popularity_score: number;
  features: string[];
  use_cases: string[];
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteResponse {
  id: string;
  user_id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  entity_type: FavoriteEntityType;
  entity_id: string;
}

export interface ChatResponse {
  id: string;
  user_id: string;
  title: string;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageItem {
  id: string;
  role: ChatMessageRole;
  content: string;
  created_at: string;
}

export interface ChatDetailResponse {
  id: string;
  user_id: string;
  title: string;
  is_archived: boolean;
  messages: ChatMessageItem[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreateRequest {
  title?: string;
  initial_message?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
}

export interface ChatArchiveRequest {
  is_archived: boolean;
}

export interface ChatMessageCreateRequest {
  content: string;
}

export interface ChatMessageResponse {
  user_message: ChatMessageItem;
  assistant_message: ChatMessageItem;
}

export interface UserPreferences {
  theme: Theme;
  notifications_enabled: boolean;
}

export interface UserProfileResponse {
  id: string;
  email: string;
  full_name: string;
  job_title: string | null;
  avatar_url: string | null;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface UserProfileUpdateRequest {
  full_name?: string;
  job_title?: string | null;
  avatar_url?: string | null;
  preferences?: Partial<UserPreferences>;
}

export interface NotificationResponse {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type: NotificationType;
  is_read: boolean;
  entity_type: 'task' | 'project' | 'chat' | null;
  entity_id: string | null;
  created_at: string;
}

export interface NotificationListResponse {
  items: NotificationResponse[];
  unread_count: number;
  pagination: PaginationMeta;
}