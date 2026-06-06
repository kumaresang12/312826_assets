export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'on_hold', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'chat_started'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'chat'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['ai_starter', 'template', 'tool', 'accelerator'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const FAVORITE_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteType = typeof FAVORITE_TYPE_OPTIONS[number];
export interface Pagination {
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
  status: TaskStatus;
  assigned_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskStatusUpdate {
  status: TaskStatus;
}
export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}
export interface ProjectTaskGroup {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
}
export interface ClientTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectTaskGroup[];
}
export interface GroupedTasksResponse {
  clients: ClientTaskGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: Pagination;
}
export interface FilterOption {
  id: string;
  name: string;
}
export interface TaskFilterOptions {
  clients: FilterOption[];
  projects: FilterOption[];
  task_types: TaskType[];
}
export interface Client {
  id: string;
  name: string;
  description: string | null;
  project_count: number;
  created_at: string;
  updated_at: string;
}
export interface ClientListResponse {
  items: Client[];
  pagination: Pagination;
}
export interface Project {
  id: string;
  name: string;
  description: string | null;
  client_id: string;
  client_name: string;
  status: ProjectStatus;
  is_favorite: boolean;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreate {
  name: string;
  description: string | null;
  client_id: string;
}
export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}
export interface DashboardSummary {
  pending_tasks: number;
  completed_tasks_today: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type?: {
    Review?: number;
    Approval?: number;
    'Input Required'?: number;
  };
}
export interface Activity {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type: EntityType | null;
  entity_id: string | null;
  timestamp: string;
}
export interface ActivityListResponse {
  items: Activity[];
}
export interface MarketplaceItem {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  short_description?: string;
  icon_url: string | null;
  popularity_score: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItem[];
  pagination: Pagination;
}
export interface Favorite {
  id: string;
  item_type: FavoriteType;
  item_id: string;
  item_name: string;
  created_at: string;
}
export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
}
export interface Chat {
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
export interface ChatCreate {
  title: string;
  project_id: string | null;
}
export interface ChatListResponse {
  items: Chat[];
  pagination: Pagination;
}
export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  role: string;
  avatar_url: string | null;
}
export interface TaskListParams {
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
export interface GroupedTasksParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  clients_page?: number;
  clients_per_page?: number;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  is_favorite?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface MarketplaceListParams {
  search?: string;
  category?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface FavoriteListParams {
  type?: string;
  page?: number;
  page_size?: number;
}
export interface ChatListParams {
  project_id?: string;
  is_archived?: boolean;
  page?: number;
  page_size?: number;
}