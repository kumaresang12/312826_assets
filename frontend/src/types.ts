export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: Record<string, unknown> | null;
}

export interface ProjectRequest {
  name: string;
  description: string;
  target_completion_date: string;
  budget: number;
  status: ProjectStatus;
  priority: ProjectPriority;
  pm_id: string | null;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description: string;
  target_completion_date: string;
  budget: number;
  status: ProjectStatus;
  priority: ProjectPriority;
  pm_id: string | null;
  pm_name: string | null;
  component_count: number;
  completed_components: number;
  progress_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentRequest {
  project_id: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  priority: number;
  status: ComponentStatus;
  assigned_to: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  react_path: string | null;
  angular_path: string | null;
}

export interface ComponentResponse {
  id: string;
  project_id: string;
  project_name: string;
  name: string;
  description: string | null;
  component_type: ComponentType;
  priority: number;
  status: ComponentStatus;
  assigned_to: string | null;
  assignee_name: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  react_path: string | null;
  angular_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMemberRequest {
  name: string;
  email: string;
  role: TeamMemberRole;
  is_active: boolean;
  hourly_rate: number | null;
  skills: string[] | null;
}

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  is_active: boolean;
  hourly_rate: number | null;
  skills: string[] | null;
  assigned_components_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectListParams {
  status?: ProjectStatus;
  priority?: ProjectPriority;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ProjectListResponse {
  projects: ProjectResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface ComponentListParams {
  project_id?: string;
  status?: ComponentStatus;
  priority?: number;
  assigned_to?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  components: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface TeamMemberListParams {
  role?: TeamMemberRole;
  is_active?: boolean;
  search?: string;
}

export const PROJECT_STATUS_OPTIONS = ['planning', 'in_progress', 'completed', 'paused'] as const;
export type ProjectStatus = typeof PROJECT_STATUS_OPTIONS[number];

export const PROJECT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ProjectPriority = typeof PROJECT_PRIORITY_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['not_started', 'in_progress', 'testing', 'completed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['ui_component', 'service', 'utility', 'test', 'page'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const TEAM_MEMBER_ROLE_OPTIONS = ['architect', 'lead_engineer', 'engineer', 'devops', 'qa', 'pm'] as const;
export type TeamMemberRole = typeof TEAM_MEMBER_ROLE_OPTIONS[number];

export type CreateProjectRequest = Omit<ProjectRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateProjectRequest = Omit<ProjectRequest, 'id' | 'created_at' | 'updated_at'>;

export type CreateComponentRequest = Omit<ComponentRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateComponentRequest = Omit<ComponentRequest, 'id' | 'created_at' | 'updated_at'>;

export type CreateTeamMemberRequest = Omit<TeamMemberRequest, 'id' | 'created_at' | 'updated_at'>;
export type UpdateTeamMemberRequest = Omit<TeamMemberRequest, 'id' | 'created_at' | 'updated_at'>;