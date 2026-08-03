export const TASK_STATUS_OPTIONS = ['not_started', 'in_progress', 'blocked', 'completed'] as const;
export type TaskStatus = typeof TASK_STATUS_OPTIONS[number];
export const TASK_PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type TaskPriority = typeof TASK_PRIORITY_OPTIONS[number];
export const TASK_PHASE_OPTIONS = ['core_migration', 'feature_completion', 'cutover', 'stabilization'] as const;
export type TaskPhase = typeof TASK_PHASE_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['react_champion', 'senior_dev', 'mid_dev', 'learner'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];

export interface TaskResponse {
  id: string;
  task_number: string;
  title: string;
  description: string | null;
  phase: TaskPhase;
  priority: TaskPriority;
  status: TaskStatus;
  assignee_id: string | null;
  assignee_name: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  component_name: string | null;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  title: string;
  description?: string;
  phase: TaskPhase;
  priority: TaskPriority;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  component_name?: string | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  phase?: TaskPhase;
  priority?: TaskPriority;
  status?: TaskStatus;
  assignee_id?: string | null;
  due_date?: string | null;
  estimated_hours?: number | null;
  actual_hours?: number | null;
  component_name?: string | null;
}

export interface TaskListParams {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  phase?: TaskPhase;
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
  skills: string | null;
  is_active: boolean;
  assigned_tasks_count: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  skills?: string | null;
  is_active?: boolean;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  skills?: string | null;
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

export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string | null;
  severity: IssueSeverity;
  status: IssueStatus;
  task_id: string | null;
  task_title: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IssueCreate {
  title: string;
  description?: string | null;
  severity: IssueSeverity;
  status?: IssueStatus;
  task_id?: string | null;
  resolution_notes?: string | null;
}

export interface IssueUpdate {
  title?: string;
  description?: string | null;
  severity?: IssueSeverity;
  status?: IssueStatus;
  task_id?: string | null;
  resolution_notes?: string | null;
}

export interface IssueListParams {
  search?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  task_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface IssueListResponse {
  items: IssueResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardStats {
  total_tasks: number;
  tasks_by_status: {
    not_started: number;
    in_progress: number;
    blocked: number;
    completed: number;
  };
  tasks_by_phase: {
    core_migration: number;
    feature_completion: number;
    cutover: number;
    stabilization: number;
  };
  open_issues_count: number;
  critical_issues_count: number;
  overdue_tasks_count: number;
  completion_percentage: number;
  active_team_members: number;
}