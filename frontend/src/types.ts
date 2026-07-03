export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details: object | null;
}

export interface PaginationResponse {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}

export const PHASE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'on_hold'] as const;
export type PhaseStatus = typeof PHASE_STATUS_OPTIONS[number];

export interface PhaseRequest {
  name: string;
  description: string;
  start_week: number;
  end_week: number;
  target_components: number;
  status?: PhaseStatus;
}

export interface PhaseResponse {
  id: string;
  name: string;
  description: string;
  start_week: number;
  end_week: number;
  target_components: number;
  completed_components: number;
  status: PhaseStatus;
  completion_percentage: number;
  created_at: string;
  updated_at: string;
}

export const COMPONENT_TYPE_OPTIONS = ['component', 'service', 'module', 'directive', 'pipe'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];

export interface ComponentRequest {
  name: string;
  type: ComponentType;
  description?: string;
  phase_id: string;
  assigned_to?: string;
  priority: Priority;
  status?: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  completion_percentage?: number;
  notes?: string;
}

export interface ComponentResponse {
  id: string;
  name: string;
  type: ComponentType;
  description?: string;
  phase_id: string;
  phase_name?: string;
  assigned_to?: string;
  assignee_name?: string;
  priority: Priority;
  status: ComponentStatus;
  estimated_hours?: number;
  actual_hours?: number;
  completion_percentage: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const TEAM_ROLE_OPTIONS = ['architect', 'developer', 'tester', 'designer', 'pm', 'scrum_master'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];

export const TEAM_STATUS_OPTIONS = ['active', 'inactive', 'on_leave'] as const;
export type TeamStatus = typeof TEAM_STATUS_OPTIONS[number];

export interface TeamMemberRequest {
  name: string;
  email: string;
  role: TeamRole;
  status?: TeamStatus;
  skills?: string[];
  hourly_rate?: number;
}

export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  status: TeamStatus;
  skills?: string[];
  hourly_rate?: number;
  assigned_components: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardStatsResponse {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  overall_completion: number;
  phases_summary: {
    phase_name: string;
    status: PhaseStatus;
    completion_percentage: number;
  }[];
  team_utilization: {
    active_members: number;
    total_members: number;
    utilization_percentage: number;
  };
}

export interface ComponentListParams {
  phase_id?: string;
  status?: ComponentStatus;
  priority?: Priority;
  search?: string;
  sort_by?: 'name' | 'status' | 'priority' | 'completion_percentage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  data: ComponentResponse[];
  pagination: PaginationResponse;
}