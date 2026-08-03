export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'migrated', 'decommissioned'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = ['foundation', 'coexistence', 'acceleration', 'completion'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const CATEGORY_OPTIONS = ['critical_path', 'high_traffic', 'medium_traffic', 'low_traffic'] as const;
export type Category = typeof CATEGORY_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'tech_lead', 'qa_engineer', 'devops_engineer'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const PROFICIENCY_OPTIONS = ['angular_only', 'learning_react', 'react_proficient', 'react_expert'] as const;
export type Proficiency = typeof PROFICIENCY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const ISSUE_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type IssueStatus = typeof ISSUE_STATUS_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  status: ComponentStatus;
  wave: Wave;
  category: Category;
  angular_path: string | null;
  react_path: string | null;
  test_coverage: number;
  rollout_percentage: number;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  wave: Wave;
  category: Category;
  angular_path?: string;
  react_path?: string;
  test_coverage?: number;
  assigned_to_id?: string | null;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  status?: ComponentStatus;
  wave?: Wave;
  category?: Category;
  angular_path?: string;
  react_path?: string;
  test_coverage?: number;
  rollout_percentage?: number;
  assigned_to_id?: string | null;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: Wave;
  category?: Category;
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
  role: Role;
  proficiency: Proficiency;
  training_hours: number;
  components_assigned: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  proficiency?: Proficiency;
  training_hours?: number;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  proficiency?: Proficiency;
  training_hours?: number;
}

export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  proficiency?: Proficiency;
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
  severity: Severity;
  status: IssueStatus;
  component_id: string | null;
  component_name: string | null;
  assignee_id: string | null;
  assignee_name: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface IssueCreate {
  title: string;
  description?: string;
  severity: Severity;
  component_id?: string | null;
  assignee_id?: string | null;
}

export interface IssueUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: IssueStatus;
  component_id?: string | null;
  assignee_id?: string | null;
  resolution_notes?: string;
}

export interface IssueListParams {
  search?: string;
  severity?: Severity;
  status?: IssueStatus;
  component_id?: string;
  assignee_id?: string;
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
  total_components: number;
  migrated_components: number;
  in_progress_components: number;
  pending_components: number;
  migration_percentage: number;
  average_test_coverage: number;
  open_issues: number;
  critical_issues: number;
  team_size: number;
  react_proficient_count: number;
  average_training_hours: number;
  components_by_wave: {
    foundation: number;
    coexistence: number;
    acceleration: number;
    completion: number;
  };
  components_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    migrated: number;
    decommissioned: number;
  };
}