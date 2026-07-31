export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_COMPLEXITY_OPTIONS = ['simple', 'medium', 'complex', 'very_complex', 'critical'] as const;
export type ComponentComplexity = typeof COMPONENT_COMPLEXITY_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['senior_engineer', 'mid_level_engineer', 'qa_engineer', 'devops_engineer'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  complexity: ComponentComplexity;
  status: ComponentStatus;
  phase: number;
  assignee_id: string | null;
  assignee_name: string | null;
  test_coverage: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  complexity: ComponentComplexity;
  status?: ComponentStatus;
  phase: number;
  assignee_id?: string;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  complexity?: ComponentComplexity;
  status?: ComponentStatus;
  phase?: number;
  assignee_id?: string | null;
  test_coverage?: number;
  notes?: string;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  complexity?: ComponentComplexity;
  phase?: number;
  assignee_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ComponentListResponse {
  items: Component[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  react_proficiency: number;
  is_active: boolean;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  react_proficiency?: number;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  react_proficiency?: number;
  is_active?: boolean;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface TeamMemberListResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface MigrationIssue {
  id: string;
  issue_number: string;
  title: string;
  description: string | null;
  severity: IssueSeverity;
  status: IssueStatus;
  component_id: string | null;
  component_name: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface MigrationIssueCreate {
  title: string;
  description?: string;
  severity: IssueSeverity;
  status?: IssueStatus;
  component_id?: string;
  resolution?: string;
}
export interface MigrationIssueUpdate {
  title?: string;
  description?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  component_id?: string | null;
  resolution?: string;
}
export interface MigrationIssueListParams {
  search?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  component_id?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface MigrationIssueListResponse {
  items: MigrationIssue[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardStats {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  pending_components: number;
  testing_components: number;
  average_test_coverage: number;
  open_issues: number;
  critical_issues: number;
  team_size: number;
  completion_percentage: number;
}