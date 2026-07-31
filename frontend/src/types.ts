export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'deployed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const EPIC_OPTIONS = ['M1', 'M2', 'M3', 'M4'] as const;
export type Epic = typeof EPIC_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'tech_lead', 'qa_engineer', 'project_manager', 'architect'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const TEAM_OPTIONS = ['migration', 'bau'] as const;
export type Team = typeof TEAM_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  epic: Epic;
  description: string;
  status: ModuleStatus;
  progress_percent: number;
  target_date: string | null;
  rollout_percentage: number;
  lighthouse_score: number | null;
  code_coverage: number | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  epic: Epic;
  description: string;
  target_date?: string | null;
  rollout_percentage?: number;
}
export interface ModuleUpdate {
  name?: string;
  epic?: Epic;
  description?: string;
  status?: ModuleStatus;
  progress_percent?: number;
  target_date?: string | null;
  rollout_percentage?: number;
  lighthouse_score?: number | null;
  code_coverage?: number | null;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  epic?: Epic;
  sort_by?: 'name' | 'status' | 'progress_percent' | 'target_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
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
  story_points: number | null;
  due_date: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string | null;
  module_id: string;
  assignee_id?: string | null;
  priority: Priority;
  story_points?: number | null;
  due_date?: string | null;
}
export interface TaskUpdate {
  title?: string;
  description?: string | null;
  module_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  story_points?: number | null;
  due_date?: string | null;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee_id?: string;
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
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  team: Team;
  skills: string | null;
  is_active: boolean;
  tasks_assigned: number;
  tasks_completed: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  team: Team;
  skills?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  team?: Team;
  skills?: string | null;
  is_active?: boolean;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  team?: Team;
  sort_by?: 'name' | 'role' | 'team' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_modules: number;
  modules_deployed: number;
  modules_in_progress: number;
  overall_progress_percent: number;
  total_tasks: number;
  tasks_completed: number;
  tasks_blocked: number;
  overdue_tasks: number;
  average_lighthouse_score: number | null;
  average_code_coverage: number | null;
  team_velocity: number;
  migration_team_count: number;
  bau_team_count: number;
}