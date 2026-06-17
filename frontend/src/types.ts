export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'migrated', 'tested', 'deployed'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];
export const COMPONENT_PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type ComponentPriority = typeof COMPONENT_PRIORITY_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const FRAMEWORK_OPTIONS = ['jasmine_karma', 'cypress', 'jest'] as const;
export type Framework = typeof FRAMEWORK_OPTIONS[number];
export const TEST_SUITE_STATUS_OPTIONS = ['not_started', 'writing', 'passing', 'failing'] as const;
export type TestSuiteStatus = typeof TEST_SUITE_STATUS_OPTIONS[number];
export const INCIDENT_SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type IncidentSeverity = typeof INCIDENT_SEVERITY_OPTIONS[number];
export const INCIDENT_STATUS_OPTIONS = ['open', 'investigating', 'resolved', 'closed'] as const;
export type IncidentStatus = typeof INCIDENT_STATUS_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description?: string;
  original_path: string;
  target_path?: string;
  priority: ComponentPriority;
  status: ComponentStatus;
  assignee?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreateRequest {
  name: string;
  description?: string;
  original_path: string;
  target_path?: string;
  priority: ComponentPriority;
  status?: ComponentStatus;
  assignee?: string;
  notes?: string;
}

export interface ComponentUpdateRequest {
  name?: string;
  description?: string;
  original_path?: string;
  target_path?: string;
  priority?: ComponentPriority;
  status?: ComponentStatus;
  assignee?: string;
  notes?: string;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ComponentListParams {
  search?: string;
  status?: ComponentStatus;
  priority?: ComponentPriority;
  sort_by?: 'name' | 'status' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestSuiteResponse {
  id: string;
  name: string;
  description?: string;
  component_id: string;
  component_name?: string;
  test_type: TestType;
  framework: Framework;
  status: TestSuiteStatus;
  test_count: number;
  passing_count: number;
  file_path?: string;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteCreateRequest {
  name: string;
  description?: string;
  component_id: string;
  test_type: TestType;
  framework?: Framework;
  status?: TestSuiteStatus;
  test_count?: number;
  passing_count?: number;
  file_path?: string;
}

export interface TestSuiteUpdateRequest {
  name?: string;
  description?: string;
  component_id?: string;
  test_type?: TestType;
  framework?: Framework;
  status?: TestSuiteStatus;
  test_count?: number;
  passing_count?: number;
  file_path?: string;
}

export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TestSuiteListParams {
  search?: string;
  component_id?: string;
  test_type?: TestType;
  status?: TestSuiteStatus;
  sort_by?: 'name' | 'test_type' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface IncidentResponse {
  id: string;
  incident_number: string;
  title: string;
  description?: string;
  component_id?: string;
  component_name?: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reporter?: string;
  assignee?: string;
  resolution?: string;
  created_at: string;
  updated_at: string;
}

export interface IncidentCreateRequest {
  title: string;
  description?: string;
  component_id?: string;
  severity: IncidentSeverity;
  status?: IncidentStatus;
  reporter?: string;
  assignee?: string;
  resolution?: string;
}

export interface IncidentUpdateRequest {
  title?: string;
  description?: string;
  component_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  reporter?: string;
  assignee?: string;
  resolution?: string;
}

export interface IncidentListResponse {
  items: IncidentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IncidentListParams {
  search?: string;
  component_id?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DashboardStatsResponse {
  total_components: number;
  components_by_status: {
    pending: number;
    in_progress: number;
    migrated: number;
    tested: number;
    deployed: number;
  };
  total_test_suites: number;
  test_suites_by_status: {
    not_started: number;
    writing: number;
    passing: number;
    failing: number;
  };
  total_incidents: number;
  open_incidents: number;
  critical_incidents: number;
}