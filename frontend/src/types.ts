export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}
export interface HealthResponse {
  status: string;
}
export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatar_url?: string;
}
export interface Task {
  id: string;
  name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'Pending' | 'Completed';
}
export interface Step {
  id: string;
  name: string;
  tasks: Task[];
}
export interface Project {
  id: string;
  name: string;
  step_count: number;
  task_count: number;
  steps: Step[];
}
export interface Client {
  id: string;
  name: string;
  project_count: number;
  task_count: number;
  projects: Project[];
}
export interface WorklistResponse {
  clients: Client[];
  total_tasks: number;
  total_clients: number;
}
export interface FiltersResponse {
  clients: { id: string; name: string }[];
  projects: { id: string; name: string }[];
  statuses: string[];
}
export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  status?: string[];
  page?: number;
  page_size?: number;
}
export const TASK_STATUS_OPTIONS = ['Review', 'Approval', 'Input Required', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export interface StatusFilterOption {
  status: TaskStatus;
  count: number;
}
export interface DashboardStatsResponse {
  total_tasks: number;
  tasks_by_status: StatusFilterOption[];
  overdue_tasks: number;
  tasks_due_today: number;
  tasks_completed_this_week: number;
  clients_count: number;
  projects_count: number;
}
export const ACTIVITY_ACTION_OPTIONS = ['completed', 'assigned', 'updated', 'created', 'commented'] as const;
export type ActivityAction = typeof ACTIVITY_ACTION_OPTIONS[number];
export const ACTIVITY_ENTITY_TYPE_OPTIONS = ['task', 'project', 'step'] as const;
export type ActivityEntityType = typeof ACTIVITY_ENTITY_TYPE_OPTIONS[number];
export interface ActivityItem {
  id: string;
  action: ActivityAction;
  entity_type: ActivityEntityType;
  entity_id?: string;
  entity_name: string;
  project_name?: string | null;
  client_name?: string | null;
  timestamp: string;
}
export interface ActivityListResponse {
  activities: ActivityItem[];
}
export interface PaginationInfo {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}
export const MARKETPLACE_CATEGORY_OPTIONS = ['Templates', 'Tools', 'Accelerators', 'Frameworks', 'Documentation'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemSummary {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  downloads: number;
  rating: number;
  is_favorited?: boolean;
}
export interface MarketplaceListResponse {
  items: MarketplaceItemSummary[];
  pagination: PaginationInfo;
}
export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory;
  sort_by?: 'name' | 'category' | 'downloads' | 'rating' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'client', 'marketplace_item', 'task'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];
export interface FavoriteResponse {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  entity_description?: string | null;
  created_at: string;
}
export interface FavoriteCreateRequest {
  entity_type: FavoriteEntityType;
  entity_id: string;
}
export interface FavoriteListResponse {
  favorites: FavoriteResponse[];
  pagination: PaginationInfo;
}
export interface FavoriteListParams {
  entity_type?: FavoriteEntityType;
  page?: number;
  page_size?: number;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'On Hold', 'Completed', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ClientSummary {
  id: string;
  client_name: string;
  project_count: number;
  task_count: number;
}
export interface ClientListResponse {
  clients: ClientSummary[];
}
export interface ClientListParams {
  search?: string;
}
export interface ProjectSummary {
  id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  step_count: number;
  task_count: number;
  status?: ProjectStatus;
}
export interface ProjectListResponse {
  projects: ProjectSummary[];
  pagination: PaginationInfo;
}
export interface ProjectListParams {
  client_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TaskSummary {
  id: string;
  task_name: string;
  status: TaskStatus;
  can_complete: boolean;
  due_date?: string | null;
}
export interface StepWithTasks {
  id: string;
  step_name: string;
  phase_description?: string | null;
  task_count: number;
  tasks: TaskSummary[];
}
export interface ProjectDetailResponse {
  id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  description?: string | null;
  status?: ProjectStatus;
  steps: StepWithTasks[];
  step_count: number;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TaskResponse {
  id: string;
  task_name: string;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id?: string | null;
  status: TaskStatus;
  description?: string | null;
  due_date?: string | null;
  completed_at?: string | null;
  can_complete: boolean;
  created_at: string;
  updated_at: string;
}