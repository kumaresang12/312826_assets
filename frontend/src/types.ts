export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];

export const TASK_STATUS_OPTIONS = ['pending', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];

export interface Task {
  id: string;
  client_name: string;
  project_name: string;
  step_name: string;
  task_type: TaskType;
  status: TaskStatus;
  assigned_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface TaskStatusUpdate {
  status: TaskStatus;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface TaskListResponse {
  items: Task[];
  pagination: Pagination;
}

export interface TaskListParams {
  search?: string;
  client_name?: string[];
  project_name?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  sort_by?: 'client_name' | 'project_name' | 'step_name' | 'task_type' | 'assigned_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ProjectGroup {
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: Task[];
}

export interface ClientGroup {
  client_name: string;
  project_count: number;
  task_count: number;
  projects: ProjectGroup[];
}

export interface GroupedTasksResponse {
  clients: ClientGroup[];
  total_tasks: number;
  total_clients: number;
  pagination: Pagination;
}

export interface GroupedTasksParams {
  search?: string;
  client_name?: string;
  task_type?: TaskType;
  status?: TaskStatus;
  page?: number;
  page_size?: number;
}

export interface Client {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface ClientsResponse {
  items: Client[];
}

export const PROJECT_STATUS_OPTIONS = ['active', 'completed', 'archived'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name?: string;
  description?: string | null;
  status: ProjectStatus;
  created_at?: string;
  updated_at?: string;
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

export interface ProjectListResponse {
  items: Project[];
  pagination: Pagination;
}

export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: ProjectStatus;
  sort_by?: 'name' | 'created_at' | 'updated_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TaskTypeCount {
  task_type: TaskType;
  count: number;
}

export interface ClientTaskCount {
  client_name: string;
  count: number;
}

export interface DashboardStats {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  tasks_by_type: TaskTypeCount[];
  tasks_by_client: ClientTaskCount[];
  recent_tasks?: Task[];
}

export interface MarketplaceItem {
  id: string;
  name: string;
  description?: string | null;
  category: string;
  icon_url?: string | null;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MarketplaceListResponse {
  items: MarketplaceItem[];
  pagination: Pagination;
}

export interface MarketplaceListParams {
  search?: string;
  category?: string;
  is_featured?: boolean;
  page?: number;
  page_size?: number;
}

export const FAVORITE_ITEM_TYPE_OPTIONS = ['project', 'marketplace_item'] as const;
export type FavoriteItemType = typeof FAVORITE_ITEM_TYPE_OPTIONS[number];

export interface Favorite {
  id: string;
  item_type: FavoriteItemType;
  item_id: string;
  item_name?: string;
  created_at?: string;
}

export interface FavoriteCreate {
  item_type: FavoriteItemType;
  item_id: string;
}

export interface FavoriteListResponse {
  items: Favorite[];
  pagination: Pagination;
}

export interface FavoriteListParams {
  item_type?: FavoriteItemType;
  page?: number;
  page_size?: number;
}

export interface FilterOptions {
  clients: string[];
  projects: string[];
  task_types: TaskType[];
}