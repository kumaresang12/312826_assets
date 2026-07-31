export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_TYPE_OPTIONS = ['migration', 'testing', 'documentation', 'bug_fix', 'optimization'] as const;
export type TaskType = typeof TASK_TYPE_OPTIONS[number];
export const ROLE_OPTIONS = ['architect', 'senior_dev', 'fullstack_dev', 'qa', 'devops'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  priority: Priority;
  phase: number;
  status: ModuleStatus;
  progress: number;
  estimated_weeks: number;
  angular_loc: number | null;
  react_loc: number | null;
  test_coverage_actual: number | null;
  test_coverage_target: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  priority: Priority;
  phase: number;
  estimated_weeks: number;
  angular_loc?: number;
  test_coverage_target?: number;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  priority?: Priority;
  phase?: number;
  status?: ModuleStatus;
  progress?: number;
  estimated_weeks?: number;
  angular_loc?: number;
  react_loc?: number;
  test_coverage_actual?: number;
  test_coverage_target?: number;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  priority?: Priority;
  phase?: number;
  sort_by?: 'name' | 'priority' | 'progress' | 'created_at';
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
export interface ModuleStats {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  average_progress: number;
  by_priority: { P0: number; P1: number; P2: number; P3: number };
  by_status: { not_started: number; in_progress: number; testing: number; completed: number; blocked: number };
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
  task_type: TaskType;
  status: TaskStatus;
  story_points: number;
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
  task_type: TaskType;
  story_points: number;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  assignee_id?: string | null;
  task_type?: TaskType;
  status?: TaskStatus;
  story_points?: number;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  task_type?: TaskType;
  sort_by?: 'title' | 'status' | 'due_date' | 'story_points' | 'created_at';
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
  capacity_hours: number;
  assigned_tasks_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  avatar_url?: string | null;
  capacity_hours?: number;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  avatar_url?: string | null;
  capacity_hours?: number;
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
export interface DashboardSummary {
  total_modules: number;
  completed_modules: number;
  overall_progress: number;
  total_tasks: number;
  tasks_done: number;
  tasks_in_progress: number;
  tasks_blocked: number;
  overdue_tasks: number;
  total_story_points: number;
  completed_story_points: number;
  team_size: number;
  react_angular_ratio: number;
}