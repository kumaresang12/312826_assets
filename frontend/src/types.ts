export const TASK_STATUS_OPTIONS = ['review', 'completed', 'input_required', 'approval'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const VIEW_OPTIONS = ['hierarchical', 'flat'] as const;
export type ViewType = typeof VIEW_OPTIONS[number];

export const EXPORT_FORMAT_OPTIONS = ['csv', 'json'] as const;
export type ExportFormat = typeof EXPORT_FORMAT_OPTIONS[number];

export const ACTION_OPTIONS = ['status_changed', 'task_completed', 'task_created', 'task_assigned'] as const;
export type Action = typeof ACTION_OPTIONS[number];

export const ENTITY_TYPE_OPTIONS = ['task', 'project', 'step', 'client', 'solution'] as const;
export type EntityType = typeof ENTITY_TYPE_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['sap', 'analytics', 'integration', 'automation', 'custom'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_ENTITY_TYPE_OPTIONS = ['project', 'client', 'solution'] as const;
export type FavoriteEntityType = typeof FAVORITE_ENTITY_TYPE_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface HealthResponse {
  status: string;
  timestamp?: string;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskResponse {
  id: string;
  name: string;
  status: TaskStatus;
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  assigned_user_id?: string | null;
  can_mark_completed?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TaskDetailResponse {
  id: string;
  name: string;
  description?: string | null;
  status: TaskStatus;
  step: StepSummary;
  project: ProjectSummary;
  client: ClientSummary;
  assigned_user?: UserSummary;
  can_mark_completed?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface TaskStatusUpdateRequest {
  status: TaskStatus;
}

export interface StepSummary {
  id: string;
  name: string;
  phase_description?: string | null;
}

export interface StepWithTasks {
  id: string;
  name: string;
  phase_description?: string | null;
  task_count?: number;
  tasks: TaskResponse[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  step_count?: number;
  task_count?: number;
}

export interface ProjectWithSteps {
  id: string;
  name: string;
  client_id: string;
  step_count?: number;
  task_count?: number;
  steps: StepWithTasks[];
}

export interface ClientSummary {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
}

export interface ClientWithProjects {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
  projects: ProjectWithSteps[];
}

export interface UserSummary {
  id: string;
  name: string;
  role?: string;
  avatar_url?: string | null;
}

export interface UserProfileResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar_url?: string | null;
  created_at?: string;
}

export interface WorklistSummary {
  total_tasks: number;
  total_clients: number;
  tasks_by_status?: Record<string, number>;
}

export interface WorklistResponse {
  data: ClientWithProjects[];
  flat_data?: TaskResponse[];
  summary: WorklistSummary;
  pagination: PaginationMeta;
}

export interface FilterOption {
  id: string;
  name: string;
  count?: number;
}

export interface StatusFilterOption {
  value: TaskStatus;
  label: string;
  count?: number;
}

export interface WorklistFiltersResponse {
  clients: FilterOption[];
  projects: FilterOption[];
  steps: FilterOption[];
  statuses: StatusFilterOption[];
}

export interface WorklistExportResponse {
  exported_at?: string;
  total_tasks?: number;
  tasks: TaskResponse[];
}

export interface WorklistParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  step_id?: string[];
  status?: TaskStatus[];
  view?: ViewType;
  page?: number;
  page_size?: number;
}

export interface ExportParams {
  format?: ExportFormat;
  status?: TaskStatus[];
}

export interface DashboardStatsResponse {
  total_tasks: number;
  total_clients?: number;
  total_projects?: number;
  tasks_by_status?: {
    review?: number;
    completed?: number;
    input_required?: number;
    approval?: number;
  };
  tasks_by_client?: Array<{
    client_id?: string;
    client_name: string;
    task_count: number;
  }>;
  completion_rate?: number;
}

export interface ActivityItem {
  id: string;
  action: Action;
  entity_type: EntityType;
  entity_id?: string;
  entity_name: string;
  old_value?: string | null;
  new_value?: string | null;
  timestamp: string;
}

export interface RecentActivityResponse {
  activities: ActivityItem[];
}

export interface RecentActivityParams {
  limit?: number;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string | null;
  client_id: string;
  client_name?: string;
  step_count?: number;
  task_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string | null;
  client_id: string;
}

export interface ProjectListResponse {
  data: ProjectResponse[];
  pagination: PaginationMeta;
}

export interface ProjectListParams {
  search?: string;
  client_id?: string;
  page?: number;
  page_size?: number;
}

export interface ClientResponse {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface ClientListResponse {
  data: ClientResponse[];
  pagination: PaginationMeta;
}

export interface ClientListParams {
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ClientDetailResponse {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
  projects: ProjectResponse[];
  created_at?: string;
  updated_at?: string;
}

export interface MarketplaceSolutionResponse {
  id: string;
  name: string;
  description?: string | null;
  category: MarketplaceCategory;
  icon_url?: string | null;
  is_featured?: boolean;
  created_at?: string;
}

export interface MarketplaceSolutionDetailResponse {
  id: string;
  name: string;
  description?: string | null;
  long_description?: string | null;
  category: MarketplaceCategory;
  icon_url?: string | null;
  is_featured?: boolean;
  features?: string[];
  requirements?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface MarketplaceSolutionListResponse {
  data: MarketplaceSolutionResponse[];
  pagination: PaginationMeta;
}

export interface MarketplaceSolutionListParams {
  search?: string;
  category?: MarketplaceCategory;
  page?: number;
  page_size?: number;
}

export interface FavoriteResponse {
  id: string;
  entity_type: FavoriteEntityType;
  entity_id: string;
  entity_name: string;
  created_at?: string;
}

export interface FavoriteCreateRequest {
  entity_type: FavoriteEntityType;
  entity_id: string;
}

export interface FavoriteListResponse {
  data: FavoriteResponse[];
  pagination: PaginationMeta;
}

export interface FavoriteListParams {
  entity_type?: FavoriteEntityType;
  page?: number;
  page_size?: number;
}