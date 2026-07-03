export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface MigrationProjectRequest {
  name: string;
  description: string;
  status?: ProjectStatus;
  target_completion_date: string;
  budget?: number;
  team_size?: number;
}

export interface MigrationProjectResponse {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  target_completion_date: string;
  budget?: number;
  team_size?: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface MigrationPhaseRequest {
  project_id: string;
  name: string;
  description?: string;
  phase_number: number;
  status?: PhaseStatus;
  start_date: string;
  end_date: string;
}

export interface MigrationPhaseResponse {
  id: string;
  project_id: string;
  name: string;
  description?: string;
  phase_number: number;
  status: PhaseStatus;
  start_date: string;
  end_date: string;
  progress_percentage: number;
  component_count: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentRequest {
  project_id: string;
  phase_id?: string | null;
  name: string;
  component_type: ComponentType;
  complexity: Complexity;
  status?: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
  assigned_developer?: string;
}

export interface ComponentResponse {
  id: string;
  project_id: string;
  phase_id: string | null;
  name: string;
  component_type: ComponentType;
  complexity: Complexity;
  status: ComponentStatus;
  angular_path?: string;
  react_path?: string;
  estimated_hours?: number;
  actual_hours?: number;
  notes?: string;
  assigned_developer?: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  total_components: number;
  migrated_components: number;
  in_progress_components: number;
  overall_progress: number;
  phases_by_status: {
    not_started: number;
    in_progress: number;
    completed: number;
    blocked: number;
  };
}

export interface MigrationProjectListParams {
  status?: string;
  page?: number;
  page_size?: number;
}

export interface MigrationProjectListResponse {
  items: MigrationProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListParams {
  project_id?: string;
  phase_id?: string;
  status?: string[];
  complexity?: string[];
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface MigrationPhaseListParams {
  project_id: string;
  status?: string;
}

export interface DashboardStatsParams {
  project_id?: string;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'on_hold'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'testing', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['component', 'service', 'pipe', 'directive', 'module'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];