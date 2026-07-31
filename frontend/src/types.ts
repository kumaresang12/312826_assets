export const WAVE_OPTIONS = ['wave_0', 'wave_1', 'wave_2', 'wave_3'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const ROUTE_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'deployed', 'rolled_back'] as const;
export type RouteStatus = typeof ROUTE_STATUS_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['low', 'medium', 'high'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const ROLE_OPTIONS = ['developer', 'qa', 'devops', 'consultant'] as const;
export type Role = typeof ROLE_OPTIONS[number];
export const PROFICIENCY_OPTIONS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export type ProficiencyLevel = typeof PROFICIENCY_OPTIONS[number];
export const SEVERITY_OPTIONS = ['p0', 'p1', 'p2', 'p3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export interface RouteResponse {
  id: string;
  route_path: string;
  route_name: string;
  description: string | null;
  wave: Wave;
  complexity: Complexity;
  status: RouteStatus;
  angular_components_count: number;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_member_id: string | null;
  assigned_member_name: string | null;
  lighthouse_score: number | null;
  test_coverage_percent: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface RouteCreate {
  route_path: string;
  route_name: string;
  description?: string;
  wave: Wave;
  complexity: Complexity;
  angular_components_count?: number;
  estimated_hours?: number;
  assigned_member_id?: string | null;
  notes?: string;
}
export interface RouteUpdate {
  route_path?: string;
  route_name?: string;
  description?: string;
  wave?: Wave;
  complexity?: Complexity;
  status?: RouteStatus;
  angular_components_count?: number;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_member_id?: string | null;
  lighthouse_score?: number;
  test_coverage_percent?: number;
  notes?: string;
}
export interface RouteListParams {
  search?: string;
  wave?: Wave;
  status?: RouteStatus;
  complexity?: Complexity;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface RouteListResponse {
  items: RouteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface RouteStats {
  total_routes: number;
  by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    deployed: number;
    rolled_back: number;
  };
  by_wave: {
    wave_0: number;
    wave_1: number;
    wave_2: number;
    wave_3: number;
  };
  avg_lighthouse_score: number | null;
  avg_test_coverage: number | null;
}
export interface TeamMemberResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  proficiency_level: ProficiencyLevel;
  training_hours_completed: number;
  training_progress_percent: number;
  assigned_routes_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: Role;
  proficiency_level?: ProficiencyLevel;
  training_hours_completed?: number;
  notes?: string;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: Role;
  proficiency_level?: ProficiencyLevel;
  training_hours_completed?: number;
  notes?: string;
}
export interface TeamMemberListParams {
  search?: string;
  role?: Role;
  proficiency_level?: ProficiencyLevel;
  sort_by?: string;
  order?: 'asc' | 'desc';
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
export interface TeamStats {
  total_members: number;
  by_role: {
    developer: number;
    qa: number;
    devops: number;
    consultant: number;
  };
  by_proficiency: {
    beginner: number;
    intermediate: number;
    advanced: number;
    expert: number;
  };
  avg_training_hours: number;
  target_training_hours: number;
  members_at_target_proficiency: number;
}
export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string | null;
  severity: Severity;
  status: IncidentStatus;
  route_id: string | null;
  route_name: string | null;
  occurred_at: string;
  resolved_at: string | null;
  root_cause: string | null;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  title: string;
  description?: string;
  severity: Severity;
  route_id?: string | null;
  occurred_at: string;
  root_cause?: string;
  resolution?: string;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: Severity;
  status?: IncidentStatus;
  route_id?: string | null;
  occurred_at?: string;
  resolved_at?: string | null;
  root_cause?: string;
  resolution?: string;
}
export interface IncidentListParams {
  search?: string;
  severity?: Severity;
  status?: IncidentStatus;
  route_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_routes: number;
  routes_deployed: number;
  routes_in_progress: number;
  migration_progress_percent: number;
  current_wave: Wave;
  total_team_members: number;
  team_proficiency_percent: number;
  avg_training_hours: number;
  open_incidents: number;
  p0_p1_incidents: number;
  avg_lighthouse_score: number | null;
  avg_test_coverage: number | null;
}