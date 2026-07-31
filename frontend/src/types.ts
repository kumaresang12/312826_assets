export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['architect', 'tech_lead', 'frontend_engineer', 'qa_lead', 'consultant'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const AVAILABILITY_OPTIONS = ['available', 'busy', 'on_leave'] as const;
export type Availability = typeof AVAILABILITY_OPTIONS[number];
export const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'review', 'done', 'blocked'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: number;
  priority: number;
  start_week: number;
  end_week: number;
  status: ModuleStatus;
  progress: number;
  test_coverage: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: number;
  priority: number;
  start_week: number;
  end_week: number;
  status?: ModuleStatus;
  progress?: number;
  test_coverage?: number;
  notes?: string;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: number;
  priority?: number;
  start_week?: number;
  end_week?: number;
  status?: ModuleStatus;
  progress?: number;
  test_coverage?: number;
  notes?: string;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: number;
  sort_by?: 'name' | 'priority' | 'progress' | 'start_week' | 'created_at';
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
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  availability: Availability;
  skills: string[];
  allocation_percent: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  availability?: Availability;
  skills?: string[];
  allocation_percent?: number;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  availability?: Availability;
  skills?: string[];
  allocation_percent?: number;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  availability?: Availability;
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
  priority: TaskPriority;
  due_date: string | null;
  is_overdue: boolean;
  estimated_hours: number | null;
  actual_hours: number | null;
  created_at: string;
  updated_at: string;
}
export interface TaskCreate {
  title: string;
  description?: string;
  module_id: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number;
}
export interface TaskUpdate {
  title?: string;
  description?: string;
  module_id?: string;
  assignee_id?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string | null;
  estimated_hours?: number;
  actual_hours?: number;
}
export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  module_id?: string;
  assignee_id?: string;
  sort_by?: 'title' | 'priority' | 'status' | 'due_date' | 'created_at';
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
export interface DashboardStats {
  total_modules: number;
  completed_modules: number;
  in_progress_modules: number;
  blocked_modules: number;
  overall_progress: number;
  total_tasks: number;
  completed_tasks: number;
  overdue_tasks: number;
  team_members_count: number;
  available_members: number;
  current_week: number;
  current_phase: number;
  average_test_coverage: number;
}