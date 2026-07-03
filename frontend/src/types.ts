export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type Status = typeof STATUS_OPTIONS[number];
export const ROLE_OPTIONS = ['Solution Architect', 'Project Manager', 'Consultant', 'Developer', 'Analyst'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const ACTIVITY_TYPE_OPTIONS = ['task_completed', 'task_assigned', 'project_created', 'project_updated', 'comment_added'] as const;
export type ActivityType = typeof ACTIVITY_TYPE_OPTIONS[number];
export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'client'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['Templates', 'Accelerators', 'Tools', 'Frameworks'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface WorklistTask {
  task_id: string;
  task_name: string;
  task_type: TaskType;
  status: Status;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
}
export interface WorklistTaskListResponse {
  items: WorklistTask[];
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
export interface TaskResponse {
  id: string;
  task_name: string;
  task_type: TaskType;
  status: Status;
  step_id: string;
  assigned_user_id: string | null;
  assigned_user_name: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}
export interface HealthResponse {
  status: string;
}
export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: string[];
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_name' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface GroupedStep {
  step_id: string;
  step_name: string;
  tasks: WorklistTask[];
}
export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  steps: GroupedStep[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface WorklistGroupedResponse {
  clients: GroupedClient[];
  total_tasks: number;
  total_clients: number;
  pagination: PaginationMeta;
}
export interface WorklistGroupedParams {
  search?: string;
  client_id?: string;
  project_id?: string;
  task_type?: TaskType;
  page?: number;
  page_size?: number;
}
export interface UserResponse {
  id: string;
  user_name: string;
  email?: string;
  role: Role;
  title: string;
  avatar_url: string | null;
  created_at: string;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  total_projects: number;
  active_projects: number;
  total_clients: number;
  tasks_by_type?: {
    review?: number;
    approval?: number;
    input_required?: number;
  };
}
export interface ActivityItem {
  id: string;
  activity_type: ActivityType;
  description: string;
  entity_type?: EntityType;
  entity_id?: string;
  entity_name?: string;
  timestamp: string;
}
export interface RecentActivityResponse {
  items: ActivityItem[];
}
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  short_description?: string;
  icon_url: string | null;
  tags?: string[];
  rating?: number;
  download_count?: number;
  created_at: string;
}
export interface MarketplaceItemListResponse {
  items: MarketplaceItemResponse[];
  pagination: PaginationMeta;
}
export interface MarketplaceItemListParams {
  search?: string;
  category?: MarketplaceCategory;
  page?: number;
  page_size?: number;
}
export interface FavoriteResponse {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  project_status?: ProjectStatus;
  created_at: string;
}
export interface FavoriteListResponse {
  items: FavoriteResponse[];
  pagination: PaginationMeta;
}
export interface FavoriteListParams {
  page?: number;
  page_size?: number;
}