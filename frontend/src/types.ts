export const MODULE_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['foundation', 'pilot', 'core', 'complete'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['react_developer', 'angular_developer', 'tech_lead', 'qa_engineer', 'consultant'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export const AVAILABILITY_OPTIONS = ['available', 'partially_allocated', 'fully_allocated'] as const;
export type Availability = typeof AVAILABILITY_OPTIONS[number];
export const PROFICIENCY_OPTIONS = ['none', 'beginner', 'intermediate', 'advanced', 'expert'] as const;
export type Proficiency = typeof PROFICIENCY_OPTIONS[number];
export const DEPLOYMENT_STATUS_OPTIONS = ['scheduled', 'in_progress', 'validating', 'completed', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];
export const ENVIRONMENT_OPTIONS = ['staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];
export const ROLLOUT_PERCENTAGE_OPTIONS = [5, 25, 50, 75, 100] as const;
export type RolloutPercentage = typeof ROLLOUT_PERCENTAGE_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: ModulePhase;
  status: ModuleStatus;
  priority: number;
  planned_start_week: number;
  planned_end_week: number;
  actual_start_week: number | null;
  actual_end_week: number | null;
  progress_percent: number;
  assigned_member_id: string | null;
  assigned_member_name: string | null;
  angular_components_count: number;
  react_components_migrated: number;
  test_coverage_percent: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  priority: number;
  planned_start_week: number;
  planned_end_week: number;
  assigned_member_id?: string | null;
  angular_components_count?: number;
  notes?: string;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: ModulePhase;
  status?: ModuleStatus;
  priority?: number;
  planned_start_week?: number;
  planned_end_week?: number;
  actual_start_week?: number | null;
  actual_end_week?: number | null;
  progress_percent?: number;
  assigned_member_id?: string | null;
  angular_components_count?: number;
  react_components_migrated?: number;
  test_coverage_percent?: number;
  notes?: string;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  sort_by?: 'name' | 'priority' | 'start_date' | 'progress_percent';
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
  fte_allocation: number;
  availability: Availability;
  react_proficiency: Proficiency;
  training_hours_completed: number;
  assigned_modules_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  fte_allocation?: number;
  react_proficiency?: Proficiency;
  training_hours_completed?: number;
  notes?: string;
}

export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  fte_allocation?: number;
  availability?: Availability;
  react_proficiency?: Proficiency;
  training_hours_completed?: number;
  notes?: string;
}

export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  availability?: Availability;
  sort_by?: 'name' | 'role' | 'fte_allocation';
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

export interface DeploymentResponse {
  id: string;
  deployment_number: string;
  module_id: string;
  module_name: string;
  environment: Environment;
  status: DeploymentStatus;
  scheduled_at: string;
  started_at: string | null;
  completed_at: string | null;
  rollout_percentage: number;
  release_notes: string | null;
  health_check_url: string | null;
  lighthouse_score: number | null;
  validation_passed: boolean | null;
  rollback_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeploymentCreate {
  module_id: string;
  environment: Environment;
  scheduled_at: string;
  rollout_percentage: RolloutPercentage;
  release_notes?: string;
  health_check_url?: string;
}

export interface DeploymentUpdate {
  environment?: Environment;
  status?: DeploymentStatus;
  scheduled_at?: string;
  rollout_percentage?: RolloutPercentage;
  release_notes?: string;
  health_check_url?: string;
  lighthouse_score?: number | null;
  validation_passed?: boolean | null;
}

export interface DeploymentListParams {
  module_id?: string;
  status?: DeploymentStatus;
  environment?: Environment;
  sort_by?: 'scheduled_at' | 'rollout_percentage' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface RollbackRequest {
  reason: string;
}

export interface DashboardSummary {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  modules_not_started: number;
  overall_progress_percent: number;
  current_week: number;
  total_weeks: number;
  team_members_count: number;
  total_training_hours_completed: number;
  deployments_this_week: number;
  successful_deployments: number;
  rolled_back_deployments: number;
  average_test_coverage: number;
}