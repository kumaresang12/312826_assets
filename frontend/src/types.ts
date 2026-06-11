export type TaskType = 'Review' | 'Approval' | 'Input Required';
export const TASK_TYPE_OPTIONS: TaskType[] = ['Review', 'Approval', 'Input Required'];
export type TaskStatus = 'Pending' | 'Completed';
export const TASK_STATUS_OPTIONS: TaskStatus[] = ['Pending', 'Completed'];
export type WorklistView = 'flat' | 'grouped';
export type SortBy = 'project_name' | 'client_name' | 'step_name' | 'task_type' | 'assigned_at';
export type SortOrder = 'asc' | 'desc';
export type MarketplaceCategory = 'Agent' | 'Prompt' | 'Template' | 'Dataset';
export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = ['Agent', 'Prompt', 'Template', 'Dataset'];
export type FavoriteType = 'project' | 'marketplace_item' | 'task';
export type NotificationType = 'task_assigned' | 'task_completed' | 'system';
export type Theme = 'light' | 'dark';

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface Pagination {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface Client {
  id: string;
  name: string;
  project_count?: number;
  task_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Project {
  id: string;
  name: string;
  client_id: string;
  client_name?: string;
  step_count?: number;
  task_count?: number;
  is_deleted?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectCreate { name: string; client_id: string; }
export interface ProjectUpdate { name?: string; client_id?: string; }
export interface PaginatedProjects { items: Project[]; pagination: Pagination; }

export interface Step {
  id: string;
  name: string;
  project_id: string;
  journey_id?: string | null;
  is_deleted?: boolean;
  created_at?: string;
}

export interface WorklistTask {
  id: string;
  client_id: string;
  client_name: string;
  project_id: string;
  project_name: string;
  step_id: string;
  step_name: string;
  journey_id?: string | null;
  task_type: TaskType;
  status: TaskStatus;
  assigned_to_user_id?: string;
  assigned_at: string;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PaginatedWorklistTasks { items: WorklistTask[]; pagination: Pagination; }

export interface WorklistTaskParams {
  search?: string;
  client_id?: string[];
  project_id?: string[];
  task_type?: TaskType[];
  status?: TaskStatus;
  view?: WorklistView;
  sort_by?: SortBy;
  order?: SortOrder;
  page?: number;
  page_size?: number;
}

export interface GroupedProject {
  project_id: string;
  project_name: string;
  step_count: number;
  task_count: number;
  tasks: WorklistTask[];
}
export interface GroupedClient {
  client_id: string;
  client_name: string;
  project_count: number;
  task_count: number;
  projects: GroupedProject[];
}
export interface GroupedWorklistResponse {
  total_tasks: number;
  total_clients: number;
  pagination: Pagination;
  clients: GroupedClient[];
}

export interface WorklistFilterOptions {
  clients: { id: string; name: string; count: number }[];
  projects: { id: string; name: string; count: number }[];
  task_types: { value: TaskType; count: number }[];
}

export interface DashboardSummary {
  total_tasks: number;
  pending_tasks: number;
  completed_tasks: number;
  distinct_clients: number;
  distinct_projects: number;
  tasks_by_type: { Review: number; Approval: number; 'Input Required': number };
}

export interface MarketplaceItem {
  id: string;
  name: string;
  category: MarketplaceCategory;
  description: string;
  publisher?: string;
  rating?: number;
  usage_count?: number;
  created_at?: string;
}
export interface PaginatedMarketplaceItems { items: MarketplaceItem[]; pagination: Pagination; }

export interface Favorite {
  id: string;
  type: FavoriteType;
  target_id: string;
  label: string;
  created_at?: string;
}
export interface FavoriteCreate { type: FavoriteType; target_id: string; }

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  type?: NotificationType;
  link_url?: string | null;
  created_at: string;
}
export interface NotificationList { items: Notification[]; unread_count: number; }

export interface GlobalSearchResults {
  query: string;
  tasks: WorklistTask[];
  projects: Project[];
  clients: Client[];
}

export interface UserPreferences { theme: Theme; results_per_page: number; }
export interface UserPreferencesUpdate { theme?: Theme; results_per_page?: number; }

export interface Chat {
  id: string;
  title: string;
  last_message_at?: string | null;
  created_at: string;
}
export interface ChatCreate { title: string; }