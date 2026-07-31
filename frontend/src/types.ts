export const MODULE_STATUS_OPTIONS = ['pending', 'in_progress', 'completed', 'blocked'] as const;
export type ModuleStatus = typeof MODULE_STATUS_OPTIONS[number];
export const MODULE_PHASE_OPTIONS = ['foundation', 'pilot', 'accelerated', 'completion'] as const;
export type ModulePhase = typeof MODULE_PHASE_OPTIONS[number];
export const SPRINT_STATUS_OPTIONS = ['planned', 'active', 'completed'] as const;
export type SprintStatus = typeof SPRINT_STATUS_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['critical', 'major', 'minor'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export interface ModuleResponse {
  id: string;
  name: string;
  description: string | null;
  phase: ModulePhase;
  status: ModuleStatus;
  priority: number;
  traffic_percentage: number;
  progress: number;
  target_fcp_ms: number;
  target_tti_ms: number;
  actual_fcp_ms: number | null;
  actual_tti_ms: number | null;
  assigned_developer: string | null;
  created_at: string;
  updated_at: string;
}

export interface ModuleCreate {
  name: string;
  description?: string;
  phase: ModulePhase;
  priority: number;
  traffic_percentage?: number;
  target_fcp_ms?: number;
  target_tti_ms?: number;
  assigned_developer?: string;
}

export interface ModuleUpdate {
  name?: string;
  description?: string;
  phase?: ModulePhase;
  status?: ModuleStatus;
  priority?: number;
  traffic_percentage?: number;
  progress?: number;
  target_fcp_ms?: number;
  target_tti_ms?: number;
  actual_fcp_ms?: number;
  actual_tti_ms?: number;
  assigned_developer?: string;
}

export interface ModuleListParams {
  search?: string;
  status?: ModuleStatus;
  phase?: ModulePhase;
  sort_by?: 'name' | 'priority' | 'progress' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ModuleListResponse {
  items: ModuleResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SprintResponse {
  id: string;
  name: string;
  goal: string | null;
  start_date: string;
  end_date: string;
  status: SprintStatus;
  velocity_target: number;
  velocity_actual: number | null;
  created_at: string;
  updated_at: string;
}

export interface SprintCreate {
  name: string;
  goal?: string;
  start_date: string;
  end_date: string;
  velocity_target?: number;
}

export interface SprintUpdate {
  name?: string;
  goal?: string;
  start_date?: string;
  end_date?: string;
  status?: SprintStatus;
  velocity_target?: number;
  velocity_actual?: number;
}

export interface SprintListParams {
  search?: string;
  status?: SprintStatus;
  sort_by?: 'name' | 'start_date' | 'end_date' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface SprintListResponse {
  items: SprintResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string | null;
  severity: IncidentSeverity;
  status: IncidentStatus;
  module_id: string;
  module_name: string;
  root_cause: string | null;
  resolution: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  title: string;
  description?: string;
  severity: IncidentSeverity;
  module_id: string;
  root_cause?: string;
  resolution?: string;
}

export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  module_id?: string;
  root_cause?: string;
  resolution?: string;
  resolved_at?: string;
}

export interface IncidentListParams {
  search?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  module_id?: string;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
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

export interface DashboardStats {
  total_modules: number;
  modules_completed: number;
  modules_in_progress: number;
  modules_blocked: number;
  overall_progress: number;
  total_incidents: number;
  open_incidents: number;
  critical_incidents: number;
  current_sprint: string | null;
  current_sprint_status: string | null;
  avg_fcp_ms: number | null;
  avg_tti_ms: number | null;
}