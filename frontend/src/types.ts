export const TASK_TYPE_OPTIONS = ['review', 'approval', 'input_required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'integration'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['project', 'marketplace_item', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_assigned', 'task_completed', 'project_created', 'project_updated', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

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
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorklistTaskListResponse {
  items: WorklistTask[];
  pagination: PaginationMeta;
}

export interface WorklistTaskStatusUpdate {
  status: TaskStatus;
}

export interface ProjectGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}

export interface ClientGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface WorklistGroupedResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}

export interface FilterOption {
  id: string;
  name: string;
}

export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}

export interface ClientCreate {
  name: string;
  description?: string | null;
}

export interface ClientUpdate {
  name?: string;
  description?: string | null;
}

export interface ClientResponse {
  id: string;
  name: string;
  description: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}

export interface StepResponse {
  id: string;
  name: string;
  project_id: string;
  description: string | null;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: ProjectStatus;
  steps: StepResponse[];
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  tasks_by_type: { task_type: TaskType; count: number }[];
  tasks_by_client: { client_id: string; client_name: string; count: number }[];
}

export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: 'task' | 'project' | 'chat';
  entity_id: string;
  entity_name: string | null;
  created_at: string;
}

export interface RecentActivityResponse {
  items: ActivityItem[];
}

export interface MarketplaceItem {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: PaginationMeta;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  full_description: string;
  icon_url: string | null;
  popularity_score: number;
  is_featured: boolean;
  features: string[];
  created_at: string;
  updated_at: string;
}

export interface FavoriteCreate {
  entity_type: EntityType;
  entity_id: string;
}

export interface FavoriteResponse {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  entity_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface ChatCreate {
  title?: string | null;
  project_id?: string | null;
}

export interface ChatUpdate {
  title?: string;
  is_archived?: boolean;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  message_count: number;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  is_archived: boolean;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatMessageCreate {
  content: string;
  agent?: string | null;
}

export interface ChatMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url: string | null;
  created_at: string;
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
  view?: string;
}