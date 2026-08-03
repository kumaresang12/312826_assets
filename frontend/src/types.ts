export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'rolled_back'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PHASE_OPTIONS = ['foundation', 'pilot', 'parallel_runtime', 'cutover'] as const;
export type Phase = typeof PHASE_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const SEVERITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'] as const;
export type Severity = typeof SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string | null;
  react_path: string | null;
  phase: Phase;
  status: ComponentStatus;
  priority: number;
  estimated_hours: number | null;
  actual_hours: number | null;
  assigned_developer: string | null;
  rollout_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  phase: Phase;
  priority: number;
  estimated_hours?: number;
  assigned_developer?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  react_path?: string;
  phase?: Phase;
  status?: ComponentStatus;
  priority?: number;
  estimated_hours?: number;
  actual_hours?: number;
  assigned_developer?: string;
  rollout_percentage?: number;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  phase?: Phase;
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
}

export interface TestResultResponse {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests: number;
  coverage_percent: number | null;
  duration_seconds: number | null;
  passed: boolean;
  notes: string | null;
  run_date: string;
  created_at: string;
}

export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  total_tests: number;
  passed_tests: number;
  failed_tests: number;
  skipped_tests?: number;
  coverage_percent?: number;
  duration_seconds?: number;
  notes?: string;
}

export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description: string | null;
  component_id: string | null;
  component_name: string | null;
  severity: Severity;
  status: IncidentStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  reported_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  title: string;
  description?: string;
  component_id?: string;
  severity: Severity;
  reported_by?: string;
}

export interface IncidentUpdate {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: Severity;
  status?: IncidentStatus;
  resolution_notes?: string;
  assigned_to?: string;
}

export interface IncidentListParams {
  search?: string;
  component_id?: string;
  severity?: Severity;
  status?: IncidentStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
}

export interface DashboardStats {
  total_components: number;
  components_completed: number;
  components_in_progress: number;
  components_pending: number;
  overall_progress_percent: number;
  avg_coverage_percent: number;
  open_incidents: number;
  p0_incidents: number;
  total_test_runs: number;
  recent_test_pass_rate: number;
}