export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['foundation', 'core_features', 'advanced_features', 'optimization'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'in_review', 'completed', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['program_manager', 'tech_lead', 'frontend_developer', 'qa_engineer', 'devops_engineer', 'business_analyst'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const AVAILABILITY_OPTIONS = ['available', 'partially_available', 'unavailable'] as const;
export type Availability = typeof AVAILABILITY_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: ModulePhase;
  status: ModuleStatus;
  priority: Priority;
  progress: number;
  estimated_hours: number | null;
  actual_hours: number;
  target_start_date: string | null;
  target_end_date: string | null;
  notes: string | null;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  priority: Priority;
  estimated_hours?: number;
  target_start_date?: string;
  target_end_date?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: ModulePhase;
  status?: ModuleStatus;
  priority?: Priority;
  progress?: number;
  estimated_hours?: number;
  actual_hours?: number;
  target_start_date?: string;
  target_end_date?: string;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  priority?: Priority;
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
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  allocation: number;
  availability: Availability;
  skills: string | null;
  assigned_task_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  allocation?: number;
  skills?: string;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  allocation?: number;
  availability?: Availability;
  skills?: string;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  availability?: Availability;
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
  estimated_hours: number | null;
  actual_hours: number;
  due_date: string | null;
  is_overdue: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  assignee_id?: string | null;
  priority?: Priority;
  estimated_hours?: number;
  due_date?: string;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: Priority;
  estimated_hours?: number;
  actual_hours?: number;
  due_date?: string;
  completed_at?: string | null;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  assignee_id?: string;
  status?: TaskStatus;
  priority?: Priority;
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
}
export interface DashboardStats {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  total_team_members: number;
  available_team_members: number;
  overall_progress: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}