export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const ISSUE_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverity = typeof ISSUE_SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['senior_developer', 'mid_developer', 'junior_developer', 'qa_engineer', 'devops_engineer', 'product_owner'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: Phase;
  status: ModuleStatus;
  progress: number;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  target_date: string | null;
  created_at: string;
  updated_at: string;
}
export interface ModuleCreate {
  name: string;
  description?: string;
  phase: Phase;
  status?: ModuleStatus;
  progress?: number;
  assigned_to_id?: string | null;
  target_date?: string | null;
}
export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: Phase;
  status?: ModuleStatus;
  progress?: number;
  assigned_to_id?: string | null;
  target_date?: string | null;
}
export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: Phase;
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
export interface IssueResponse {
  id: string;
  issue_number: string;
  title: string;
  description: string | null;
  severity: IssueSeverity;
  status: IssueStatus;
  module_id: string;
  module_name: string;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface IssueCreate {
  title: string;
  description?: string;
  severity: IssueSeverity;
  status?: IssueStatus;
  module_id: string;
  assigned_to_id?: string | null;
  resolution_notes?: string | null;
}
export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  assigned_to_id?: string | null;
  resolution_notes?: string | null;
}
export interface IssueListParams {
  search?: string;
  severity?: IssueSeverity;
  status?: IssueStatus;
  module_id?: string;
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
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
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
  items: TeamMemberResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardStats {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  overall_progress: number;
  open_issues: number;
  critical_issues: number;
  team_size: number;
  phase_1_progress: number;
  phase_2_progress: number;
  phase_3_progress: number;
  phase_4_progress: number;
}