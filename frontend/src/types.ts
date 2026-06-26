export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const COMPLEXITY_OPTIONS = ['simple', 'moderate', 'complex'] as const;
export type Complexity = typeof COMPLEXITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'performance', 'accessibility'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['passed', 'failed', 'skipped'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['critical', 'major', 'minor', 'trivial'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];
export const WAVE_OPTIONS = [1, 2, 3, 4] as const;
export type Wave = typeof WAVE_OPTIONS[number];

export interface Component {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  react_path: string | null;
  wave: number;
  priority: Priority;
  status: ComponentStatus;
  complexity: Complexity;
  estimated_hours: number | null;
  actual_hours: number | null;
  assignee: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  react_path?: string;
  wave: number;
  priority: Priority;
  status?: ComponentStatus;
  complexity: Complexity;
  estimated_hours?: number;
  assignee?: string;
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  react_path?: string;
  wave?: number;
  priority?: Priority;
  status?: ComponentStatus;
  complexity?: Complexity;
  estimated_hours?: number;
  actual_hours?: number;
  assignee?: string;
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  wave?: number;
  priority?: Priority;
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

export interface TestResult {
  id: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  status: TestStatus;
  coverage_percent: number | null;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  duration_seconds: number | null;
  lighthouse_score: number | null;
  error_details: string | null;
  run_date: string;
  created_at: string;
  updated_at: string;
}

export interface TestResultCreate {
  component_id: string;
  test_type: TestType;
  status: TestStatus;
  coverage_percent?: number;
  tests_passed: number;
  tests_failed: number;
  tests_skipped: number;
  duration_seconds?: number;
  lighthouse_score?: number;
  error_details?: string;
  run_date: string;
}

export interface TestResultListParams {
  component_id?: string;
  test_type?: TestType;
  status?: TestStatus;
  sort_by?: string;
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestResultListResponse {
  items: TestResult[];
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
  reported_by: string;
  assigned_to: string | null;
  root_cause: string | null;
  resolution: string | null;
  reported_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreate {
  title: string;
  description: string;
  severity: IncidentSeverity;
  status?: IncidentStatus;
  component_id?: string;
  reported_by: string;
  assigned_to?: string;
  reported_at: string;
}

export interface IncidentUpdate {
  title?: string;
  description?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  component_id?: string;
  assigned_to?: string;
  root_cause?: string;
  resolution?: string;
  resolved_at?: string;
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

export interface DashboardSummary {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    tested: number;
    deployed: number;
  };
  components_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
  };
  avg_unit_coverage: number;
  avg_integration_coverage: number;
  avg_e2e_coverage: number;
  open_incidents: number;
  critical_incidents: number;
  migration_progress_percent: number;
}