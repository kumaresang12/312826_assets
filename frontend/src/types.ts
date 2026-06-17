export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const FAVORITE_TYPE_OPTIONS = ['project', 'journey', 'chat'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['AI Starters', 'Templates', 'Integrations', 'Tools'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const CHAT_ROLE_OPTIONS = ['user', 'assistant'] as const;
export type ChatRole = typeof CHAT_ROLE_OPTIONS[number];

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  journey_id: string | null;
  journey_name: string | null;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  items: TaskResponse[];
  pagination: PaginationMeta;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface GroupedTaskItem {
  id: string;
  step_id: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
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

export interface GroupedTaskListResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination?: PaginationMeta;
}

export interface ClientResponse {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ClientListResponse {
  items: ClientResponse[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status?: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
}

export interface StepResponse {
  id: string;
  name: string;
  journey_id: string;
  order?: number;
  created_at: string;
  updated_at: string;
}

export interface JourneyResponse {
  id: string;
  name: string;
  project_id: string;
  steps?: StepResponse[];
  created_at: string;
  updated_at: string;
}

export interface ProjectDetailResponse {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status?: ProjectStatus;
  journeys: JourneyResponse[];
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  description: string;
  entity_id: string | null;
  entity_type: EntityType | null;
  timestamp: string;
}

export interface DashboardSummaryResponse {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  recent_activity: ActivityItem[];
}

export interface FavoriteResponse {
  id: string;
  item_type: FavoriteType;
  item_id: string;
  item_name: string;
  created_at: string;
}

export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteCreateRequest {
  item_type: FavoriteType;
  item_id: string;
}

export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  icon_url: string | null;
  popularity_score?: number;
  created_at: string;
}

export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}

export interface MarketplaceItemDetailResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  details: string;
  icon_url: string | null;
  documentation_url: string | null;
  popularity_score?: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageResponse {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
}

export interface ChatResponse {
  id: string;
  title: string;
  archived: boolean;
  project_id: string | null;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatListResponse {
  items: ChatResponse[];
  pagination: PaginationMeta;
}

export interface ChatDetailResponse {
  id: string;
  title: string;
  archived: boolean;
  project_id: string | null;
  messages: ChatMessageResponse[];
  created_at: string;
  updated_at: string;
}

export interface ChatCreateRequest {
  title: string;
  project_id?: string | null;
}

export interface ChatUpdateRequest {
  title?: string;
  archived?: boolean;
}

export interface TaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
  view?: 'flat' | 'grouped';
}

export interface GroupedTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  clients_per_page?: number;
  page?: number;
}

export interface FavoriteListParams {
  type?: FavoriteType;
  page?: number;
  page_size?: number;
}

export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: 'name' | 'popularity' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ChatListParams {
  search?: string;
  archived?: boolean;
  page?: number;
  page_size?: number;
}