export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ModulePriority = typeof MODULE_PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['frontend_engineer', 'design_system_specialist', 'tech_lead', 'qa_engineer'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const MODULE_SORT_OPTIONS = ['name', 'phase', 'priority', 'progress', 'due_date', 'created_at'] as const;
export const TASK_SORT_OPTIONS = ['title', 'status', 'estimated_hours', 'due_date', 'created_at'] as const;
export const TEAM_SORT_OPTIONS = ['name', 'role', 'created_at'] as const;
export const ORDER_OPTIONS = ['asc', 'desc'] as const;
export interface ModuleResponse {
  id: string;
  name: string;
  description?: string;
  phase: number;
  priority: ModulePriority;
  status: ModuleStatus;
  progress: number;
  angular_loc?: number;
  react_loc?: number;
  test_coverage?: number;
  due_date?: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: number;
  priority: ModulePriority;
  status?: ModuleStatus;
  progress?: number;
  angular_loc?: number;
  react_loc?: number;
  test_coverage?: number;
  due_date?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: number;
  priority?: ModulePriority;
  status?: ModuleStatus;
  progress?: number;
  angular_loc?: number;
  react_loc?: number;
  test_coverage?: number;
  due_date?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: number;
  priority?: ModulePriority;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description?: string;
  module_id: string;
  module_name?: string;
  assignee_id?: string;
  assignee_name?: string;
  status: TaskStatus;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  assignee_id?: string;
  status?: TaskStatus;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  status?: TaskStatus;
  assignee_id?: string;
  sort_by?: string;
  order?: string;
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
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  avatar_url?: string;
  is_active: boolean;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  avatar_url?: string;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  avatar_url?: string;
  is_active?: boolean;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  is_active?: boolean;
  sort_by?: string;
  order?: string;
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
export interface DashboardSummary {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  total_tasks: number;
  tasks_done: number;
  tasks_in_progress: number;
  tasks_overdue: number;
  overall_progress: number;
  avg_test_coverage: number;
  current_phase: number;
  team_members_active: number;
}