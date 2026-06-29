export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const RISK_LEVEL_OPTIONS = ['low', 'medium', 'high'] as const;
export type RiskLevel = typeof RISK_LEVEL_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'lead', 'reviewer', 'sme'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  status: ModuleStatus;
  risk_level: RiskLevel;
  angular_path: string | null;
  react_path: string | null;
  progress: number;
  estimated_hours: number | null;
  test_coverage: number | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  risk_level: RiskLevel;
  angular_path?: string;
  react_path?: string;
  estimated_hours?: number;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  status?: ModuleStatus;
  risk_level?: RiskLevel;
  angular_path?: string;
  react_path?: string;
  progress?: number;
  estimated_hours?: number;
  test_coverage?: number;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  risk_level?: RiskLevel;
  sort_by?: 'name' | 'status' | 'risk_level' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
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
  description: string | null;
  module_id: string;
  module_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
  status: TaskStatus;
  priority: Priority;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  assignee_id?: string | null;
  priority?: Priority;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  sort_by?: 'title' | 'status' | 'priority' | 'due_date' | 'created_at';
  order?: 'asc' | 'desc';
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
  role: Role;
  avatar_url: string | null;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  avatar_url?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  avatar_url?: string | null;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  sort_by?: 'name' | 'role' | 'created_at';
  order?: 'asc' | 'desc';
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
export interface StatusCount {
  status: string;
  count: number;
}
export interface PriorityCount {
  priority: string;
  count: number;
}
export interface DashboardStats {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  average_test_coverage: number;
  overall_progress: number;
  modules_by_status: StatusCount[];
  tasks_by_priority: PriorityCount[];
}