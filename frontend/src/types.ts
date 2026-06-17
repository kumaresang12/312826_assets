export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'done', 'cancelled'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const PROJECT_STATUS_OPTIONS = ['active', 'archived', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const TASK_SORT_OPTIONS = ['created_at', 'due_date', 'priority', 'title', 'status'] as const;
export type TaskSortBy = typeof TASK_SORT_OPTIONS[number];
export const PROJECT_SORT_OPTIONS = ['created_at', 'name', 'task_count'] as const;
export type ProjectSortBy = typeof PROJECT_SORT_OPTIONS[number];
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export type Order = typeof ORDER_OPTIONS[number];
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  assignee_name: string | null;
  project_id: string | null;
  project_name: string | null;
  due_date: string | null;
  is_overdue: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}
export interface TaskCreateRequest {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  project_id?: string | null;
  due_date?: string | null;
  tags?: string[];
}
export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  project_id?: string | null;
  due_date?: string | null;
  tags?: string[];
}
export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string;
  project_id?: string;
  tag?: string[];
  due_before?: string;
  due_after?: string;
  sort_by?: TaskSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  color: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ProjectCreateRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  color?: string;
}
export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  sort_by?: ProjectSortBy;
  order?: Order;
  page?: number;
  page_size?: number;
}
export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
}
export interface TeamMemberListParams {
  search?: string;
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TagsResponse {
  items: string[];
}