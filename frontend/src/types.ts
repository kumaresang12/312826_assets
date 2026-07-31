export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'verified'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type ComponentPriority = typeof COMPONENT_PRIORITY_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export const TEAM_ROLE_OPTIONS = ['architect', 'senior_dev', 'mid_dev', 'devops', 'consultant'] as const;
export type TeamRole = typeof TEAM_ROLE_OPTIONS[number];
export interface Component {
  id: string;
  name: string;
  description: string;
  angular_path: string;
  react_path: string | null;
  status: ComponentStatus;
  priority: ComponentPriority;
  phase: number;
  complexity_score: number;
  test_coverage: number | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  notes: string | null;
  migrated_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string | null;
  status?: ComponentStatus;
  priority: ComponentPriority;
  phase: number;
  complexity_score: number;
  test_coverage?: number | null;
  assigned_to_id?: string | null;
  notes?: string | null;
}
export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string | null;
  status?: ComponentStatus;
  priority?: ComponentPriority;
  phase?: number;
  complexity_score?: number;
  test_coverage?: number | null;
  assigned_to_id?: string | null;
  notes?: string | null;
}
export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  priority?: ComponentPriority;
  phase?: number;
  sort_by?: string;
  order?: 'asc' | 'desc';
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
export interface Incident {
  id: string;
  incident_number: string;
  title: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  component_id: string | null;
  component_name: string | null;
  reported_by_id: string | null;
  reported_by_name: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  root_cause: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface IncidentCreate {
  title: string;
  description: string;
  severity: IncidentSeverity;
  status?: IncidentStatus;
  component_id?: string | null;
  reported_by_id?: string | null;
  assigned_to_id?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
}
export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  component_id?: string | null;
  reported_by_id?: string | null;
  assigned_to_id?: string | null;
  root_cause?: string | null;
  resolution?: string | null;
}
export interface IncidentListParams {
  search?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  component_id?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface IncidentListResponse {
  items: Incident[];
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
  training_hours_completed: number;
  components_migrated: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface TeamMemberCreate {
  name: string;
  email: string;
  role: TeamRole;
  react_proficiency?: number;
  training_hours_completed?: number;
  is_active?: boolean;
}
export interface TeamMemberUpdate {
  name?: string;
  email?: string;
  role?: TeamRole;
  react_proficiency?: number;
  training_hours_completed?: number;
  is_active?: boolean;
}
export interface TeamMemberListParams {
  search?: string;
  role?: TeamRole;
  sort_by?: string;
  order?: 'asc' | 'desc';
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
export interface DashboardSummary {
  total_components: number;
  components_pending: number;
  components_in_progress: number;
  components_migrated: number;
  components_verified: number;
  migration_percentage: number;
  open_incidents: number;
  p1_incidents: number;
  p2_incidents: number;
  team_avg_proficiency: number;
  total_training_hours: number;
}