export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const ROLE_OPTIONS = ['tech_lead', 'senior_engineer', 'engineer', 'qa_engineer', 'devops', 'consultant'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description?: string;
  phase: Phase;
  status: ModuleStatus;
  progress_percent: number;
  target_date?: string;
  test_coverage_percent?: number;
  notes?: string;
  task_count: number;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: Phase;
  status?: ModuleStatus;
  progress_percent?: number;
  target_date?: string;
  test_coverage_percent?: number;
  notes?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: Phase;
  status?: ModuleStatus;
  progress_percent?: number;
  target_date?: string;
  test_coverage_percent?: number;
  notes?: string;
}
export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: Phase;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description?: string;
  module_id: string;
  module_name: string;
  status: TaskStatus;
  priority: Priority;
  assignee?: string;
  due_date?: string;
  is_overdue: boolean;
  estimated_hours?: number;
  actual_hours?: number;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskListResponse {
  items: TaskResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TaskListParams {
  search?: string;
  module_id?: string;
  status?: TaskStatus;
  priority?: Priority;
  assignee?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  training_completed: boolean;
  training_week?: number;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  training_completed?: boolean;
  training_week?: number;
  is_active?: boolean;
  notes?: string;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  training_completed?: boolean;
  training_week?: number;
  is_active?: boolean;
  notes?: string;
}
export interface TeamMemberListResponse {
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  is_active?: boolean;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DashboardSummary {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  overall_progress_percent: number;
  total_tasks: number;
  tasks_done: number;
  tasks_blocked: number;
  tasks_overdue: number;
  team_members_active: number;
  team_members_trained: number;
  average_test_coverage: number;
}