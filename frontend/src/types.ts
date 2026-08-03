export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type ComponentPriority = typeof COMPONENT_PRIORITY_OPTIONS[number];
export const TEAM_MEMBER_ROLE_OPTIONS = ['migration_lead', 'senior_engineer', 'mid_engineer', 'junior_engineer', 'devops_engineer', 'qa_engineer'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export interface ComponentResponse {
  id: string;
  name: string;
  description: string;
  angular_path: string;
  react_path: string;
  phase: number;
  priority: ComponentPriority;
  status: ComponentStatus;
  estimated_hours: number;
  actual_hours: number;
  assigned_to: string | null;
  assigned_to_name: string | null;
  due_date: string | null;
  test_coverage: number;
  notes: string;
  is_overdue: boolean;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  phase: number;
  priority: ComponentPriority;
  status?: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to?: string | null;
  due_date?: string | null;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  react_path?: string;
  phase?: number;
  priority?: ComponentPriority;
  status?: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_to?: string | null;
  due_date?: string | null;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: number;
  priority?: ComponentPriority;
  assigned_to?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  allocation_percentage: number;
  skills: string;
  avatar_url: string | null;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamMemberRole;
  allocation_percentage: number;
  skills?: string;
  avatar_url?: string | null;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamMemberRole;
  allocation_percentage?: number;
  skills?: string;
  avatar_url?: string | null;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamMemberRole;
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
  description: string;
  severity: IssueSeverity;
  status: IssueStatus;
  component_id: string | null;
  component_name: string | null;
  assigned_to: string | null;
  assigned_to_name: string | null;
  resolution: string;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description?: string;
  severity: IssueSeverity;
  status?: IssueStatus;
  component_id?: string | null;
  assigned_to?: string | null;
  resolution?: string;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  component_id?: string | null;
  assigned_to?: string | null;
  resolution?: string;
}
export interface IssueListParams {
  search?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  component_id?: string;
  assigned_to?: string;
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
export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    completed: number;
    blocked: number;
  };
  components_by_phase: {
    phase_0: number;
    phase_1: number;
    phase_2: number;
    phase_3: number;
    phase_4: number;
  };
  total_issues: number;
  open_issues: number;
  p0_p1_issues: number;
  team_members_count: number;
  average_test_coverage: number;
  overdue_components_count: number;
  total_estimated_hours: number;
  total_actual_hours: number;
}