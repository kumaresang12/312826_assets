export interface WorklistTask {
  task_id: string;
  task_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'Pending' | 'Completed';
  step_id: string;
  step_name: string;
  project_id: string;
  project_name: string;
  client_id: string;
  client_name: string;
}
export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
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
  task_types: ('Review' | 'Approval' | 'Input Required')[];
}
export interface TaskResponse {
  id: string;
  task_name: string;
  task_type: 'Review' | 'Approval' | 'Input Required';
  status: 'Pending' | 'Completed';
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
  task_type?: ('Review' | 'Approval' | 'Input Required')[];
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
  task_type?: 'Review' | 'Approval' | 'Input Required';
  page?: number;
  page_size?: number;
}
export const TASK_TYPE_OPTIONS = ['Review', 'Approval', 'Input Required'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['Pending', 'Completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const MARKETPLACE_CATEGORY_OPTIONS = ['Templates', 'Accelerators', 'Tools', 'Frameworks'] as const;
export type MarketplaceCategory = typeof MARKETPLACE_CATEGORY_OPTIONS[number];
export interface MarketplaceItemResponse {
  id: string;
  name: string;
  category: 'Templates' | 'Accelerators' | 'Tools' | 'Frameworks';
  description: string;
  short_description?: string;
  icon_url?: string | null;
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
  category?: 'Templates' | 'Accelerators' | 'Tools' | 'Frameworks';
  page?: number;
  page_size?: number;
}
export const PROJECT_STATUS_OPTIONS = ['Active', 'Completed', 'On Hold', 'Cancelled'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export interface ProjectResponse {
  id: string;
  project_name: string;
  client_id: string;
  client_name: string;
  description: string | null;
  status: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  step_count: number;
  task_count: number;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  pagination: PaginationMeta;
}
export interface ProjectListParams {
  search?: string;
  client_id?: string;
  status?: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  page?: number;
  page_size?: number;
}
export interface ProjectCreateRequest {
  project_name: string;
  client_id: string;
  description?: string;
  status?: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
}
export interface FavoriteResponse {
  id: string;
  project_id: string;
  project_name: string;
  client_name: string;
  project_status?: 'Active' | 'Completed' | 'On Hold' | 'Cancelled';
  created_at: string;
}