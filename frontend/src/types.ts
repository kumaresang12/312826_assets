export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'testing', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];
export const PROJECT_PRIORITY_OPTIONS = ['P0', 'P1', 'P2'] as const;
export type ProjectPriority = typeof PROJECT_PRIORITY_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'code_review', 'testing', 'completed'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const METRIC_TYPE_OPTIONS = ['test_coverage', 'bundle_size', 'fcp_score', 'defect_count', 'accessibility_score'] as const;
export type MetricType = typeof METRIC_TYPE_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['architect', 'senior_developer', 'qa_engineer', 'devops_engineer', 'engagement_manager'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];

export interface ProjectResponse {
  id: string;
  name: string;
  description: string | null;
  priority: ProjectPriority;
  status: ProjectStatus;
  user_count: number;
  complexity: Complexity;
  start_date: string;
  target_completion_date: string;
  budget_inr: number | null;
  progress_percentage: number;
  module_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string;
  priority: ProjectPriority;
  user_count: number;
  complexity: Complexity;
  start_date: string;
  target_completion_date: string;
  budget_inr?: number;
}

export interface ProjectUpdate {
  name?: string;
  description?: string;
  priority?: ProjectPriority;
  status?: ProjectStatus;
  user_count?: number;
  complexity?: Complexity;
  start_date?: string;
  target_completion_date?: string;
  budget_inr?: number;
  progress_percentage?: number;
}

export interface ProjectListParams {
  search?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  items: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ModuleResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  description: string | null;
  complexity: Complexity;
  status: ModuleStatus;
  estimated_hours: number;
  actual_hours: number | null;
  assigned_member_id: string | null;
  assigned_member_name: string | null;
  angular_components_count: number;
  react_components_count: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  project_id: string;
  name: string;
  description?: string;
  complexity: Complexity;
  estimated_hours: number;
  assigned_member_id?: string | null;
  angular_components_count?: number;
  react_components_count?: number;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  complexity?: Complexity;
  status?: ModuleStatus;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_member_id?: string | null;
  angular_components_count?: number;
  react_components_count?: number;
  progress_percentage?: number;
}

export interface ModuleListParams {
  search?: string;
  project_id?: string;
  status?: ModuleStatus;
  complexity?: Complexity;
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

export interface QualityMetricResponse {
  id: string;
  project_id: string;
  project_name: string;
  module_id: string | null;
  module_name: string | null;
  metric_type: MetricType;
  value: number;
  target_value: number | null;
  is_passing: boolean;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}

export interface QualityMetricCreate {
  project_id: string;
  module_id?: string | null;
  metric_type: MetricType;
  value: number;
  target_value?: number | null;
  notes?: string;
}

export interface QualityMetricListParams {
  project_id?: string;
  module_id?: string;
  metric_type?: MetricType;
  from_date?: string;
  to_date?: string;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface QualityMetricListResponse {
  items: QualityMetricResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  allocation_percentage: number;
  is_active: boolean;
  assigned_modules_count: number;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  allocation_percentage: number;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  allocation_percentage?: number;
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
}

export interface DashboardSummary {
  total_projects: number;
  projects_in_progress: number;
  projects_completed: number;
  total_modules: number;
  modules_completed: number;
  overall_progress_percentage: number;
  avg_test_coverage: number | null;
  avg_bundle_size_kb: number | null;
  total_defects: number;
  active_team_members: number;
}