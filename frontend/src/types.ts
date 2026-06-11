export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export const PROJECT_STATUS_OPTIONS = ['Active', 'Archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const MARKETPLACE_CATEGORY_OPTIONS = ['Agent', 'Prompt', 'Workflow', 'Template'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];

export const FAVORITE_TARGET_OPTIONS = ['Project', 'MarketplaceItem', 'Chat'] as const;
export type FavoriteTarget = typeof FAVORITE_TARGET_OPTIONS[number];

export const SORT_BY_OPTIONS = ['client_name', 'project_name', 'step_name', 'task_type', 'assigned_at'] as const;
export type SortBy = typeof SORT_BY_OPTIONS[number];
export type SortOrder = 'asc' | 'desc';
export type ViewMode = 'flat' | 'grouped';

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Client {
  id: string;
  name: string;
  created_at?: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name?: string;
  description?: string | null;
  status?: ProjectStatus;
  created_at?: string;
  updated_at?: string;
}
export interface ProjectCreate {
  name: string;
  client_id: string;
  description?: string | null;
  status?: ProjectStatus;
}
export interface ProjectListResponse { items: Project[]; pagination: Pagination; }

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id?: string;
  step_name: string;
  journey_id?: string | null;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface WorklistTaskStatusUpdate { status: TaskStatus; }
export interface WorklistTaskGroupProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}
export interface WorklistTaskGroup {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: WorklistTaskGroupProject[];
}
export interface WorklistTaskListResponse {
  view: ViewMode;
  items?: WorklistTask[];
  groups?: WorklistTaskGroup[];
  pagination: Pagination;
}
export interface WorklistTaskListParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: SortBy;
  order?: SortOrder;
  view?: ViewMode;
  page?: number;
  page_size?: number;
}
export interface WorklistSummary {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  clients_count: number;
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description?: string | null;
  category: MarketplaceCategory;
  publisher?: string | null;
  rating?: number | null;
  created_at?: string;
}
export interface MarketplaceItemListResponse { items: MarketplaceItem[]; pagination: Pagination; }

export interface Favorite {
  id: string;
  target_type: FavoriteTarget;
  target_id: string;
  label: string;
  created_at?: string;
}
export interface FavoriteCreate {
  target_type: FavoriteTarget;
  target_id: string;
  label: string;
}

export interface Notification {
  id: string;
  title: string;
  body?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Chat {
  id: string;
  title: string;
  created_at: string;
}
export interface ChatCreate { title: string; }

export interface ProjectListParams {
  client_id?: string;
  search?: string;
  page?: number;
  page_size?: number;
}
export interface MarketplaceListParams {
  search?: string;
  category?: MarketplaceCategory[];
  page?: number;
  page_size?: number;
}