export const WAVE_OPTIONS = ['wave_1', 'wave_2', 'wave_3'] as const;
export type Wave = typeof WAVE_OPTIONS[number];

export const COMPONENT_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'blocked'] as const;
export type ComponentStatus = typeof COMPONENT_STATUS_OPTIONS[number];

export const COMPONENT_TYPE_OPTIONS = ['smart', 'presentational', 'layout', 'utility'] as const;
export type ComponentType = typeof COMPONENT_TYPE_OPTIONS[number];

export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];

export const ENVIRONMENT_OPTIONS = ['development', 'staging', 'production'] as const;
export type Environment = typeof ENVIRONMENT_OPTIONS[number];

export const DEPLOYMENT_STATUS_OPTIONS = ['pending', 'in_progress', 'canary', 'rolling_out', 'completed', 'rolled_back', 'failed'] as const;
export type DeploymentStatus = typeof DEPLOYMENT_STATUS_OPTIONS[number];

export interface ComponentResponse {
  id: string;
  name: string;
  description: string | null;
  angular_path: string;
  vue_path: string;
  wave: Wave;
  component_type: ComponentType;
  status: ComponentStatus;
  priority: number;
  dependencies: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ComponentCreate {
  name: string;
  description?: string;
  angular_path: string;
  vue_path: string;
  wave: Wave;
  component_type: ComponentType;
  priority?: number;
  dependencies?: string[];
  notes?: string;
}

export interface ComponentUpdate {
  name?: string;
  description?: string;
  angular_path?: string;
  vue_path?: string;
  wave?: Wave;
  component_type?: ComponentType;
  status?: ComponentStatus;
  priority?: number;
  dependencies?: string[];
  notes?: string;
}

export interface ComponentListParams {
  search?: string;
  wave?: Wave;
  status?: ComponentStatus;
  component_type?: ComponentType;
  sort_by?: 'name' | 'wave' | 'status' | 'priority' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ComponentListResponse {
  items: ComponentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface TestSuiteResponse {
  id: string;
  name: string;
  component_id: string;
  component_name: string;
  test_type: TestType;
  test_count: number;
  passing_count: number;
  failing_count: number;
  coverage_percent: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteCreate {
  name: string;
  component_id: string;
  test_type: TestType;
  test_count?: number;
  passing_count?: number;
  coverage_percent?: number;
  notes?: string;
}

export interface TestSuiteUpdate {
  name?: string;
  test_type?: TestType;
  test_count?: number;
  passing_count?: number;
  coverage_percent?: number;
  notes?: string;
}

export interface TestSuiteListParams {
  search?: string;
  component_id?: string;
  test_type?: TestType;
  sort_by?: 'name' | 'test_type' | 'coverage_percent' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface TestSuiteListResponse {
  items: TestSuiteResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DeploymentResponse {
  id: string;
  version: string;
  environment: Environment;
  status: DeploymentStatus;
  rollout_percentage: number;
  component_ids: string[];
  release_notes: string | null;
  rollback_reason: string | null;
  deployed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeploymentCreate {
  version: string;
  environment: Environment;
  component_ids?: string[];
  release_notes?: string;
}

export interface DeploymentUpdate {
  status?: DeploymentStatus;
  rollout_percentage?: number;
  release_notes?: string;
}

export interface DeploymentListParams {
  environment?: Environment;
  status?: DeploymentStatus;
  sort_by?: 'deployed_at' | 'environment' | 'status' | 'rollout_percentage';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface DeploymentListResponse {
  items: DeploymentResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_components: number;
  completed_components: number;
  in_progress_components: number;
  blocked_components: number;
  overall_progress_percent: number;
  wave_1_progress: number;
  wave_2_progress: number;
  wave_3_progress: number;
  average_test_coverage: number;
  total_test_suites: number;
  passing_test_suites: number;
  recent_deployments: DeploymentResponse[];
}

export interface RollbackRequest {
  reason: string;
}