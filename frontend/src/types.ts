export const WAVE_STATUS_OPTIONS = ['not_started', 'in_progress', 'completed', 'blocked'] as const;
export type WaveStatus = typeof WAVE_STATUS_OPTIONS[number];
export const WAVE_COMPLEXITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type WaveComplexity = typeof WAVE_COMPLEXITY_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'migrating', 'testing', 'deployed', 'rolled_back'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'visual', 'performance', 'accessibility', 'security'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export interface WaveResponse {
  id: string;
  name: string;
  description: string;
  complexity: WaveComplexity;
  duration_months: number;
  start_date: string;
  status: WaveStatus;
  progress_percent: number;
  application_count: number;
  created_at: string;
  updated_at: string;
}
export interface WaveCreate {
  name: string;
  description?: string;
  complexity: WaveComplexity;
  duration_months: number;
  start_date?: string;
  status?: WaveStatus;
}
export interface WaveUpdate {
  name?: string;
  description?: string;
  complexity?: WaveComplexity;
  duration_months?: number;
  start_date?: string;
  status?: WaveStatus;
  progress_percent?: number;
}
export interface WaveListParams {
  status?: WaveStatus;
  complexity?: WaveComplexity;
  sort_by?: 'name' | 'start_date' | 'status' | 'progress_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface WaveListResponse {
  items: WaveResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string;
  wave_id: string;
  wave_name: string;
  repository_url: string;
  status: ApplicationStatus;
  test_coverage: number;
  lighthouse_score: number;
  bundle_size_kb: number;
  target_bundle_size_kb: number;
  target_lighthouse_score: number;
  rollout_percent: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave_id: string;
  repository_url?: string;
  target_bundle_size_kb?: number;
  target_lighthouse_score?: number;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave_id?: string;
  repository_url?: string;
  status?: ApplicationStatus;
  test_coverage?: number;
  lighthouse_score?: number;
  bundle_size_kb?: number;
  target_bundle_size_kb?: number;
  target_lighthouse_score?: number;
  rollout_percent?: number;
}
export interface ApplicationListParams {
  wave_id?: string;
  status?: ApplicationStatus;
  search?: string;
  sort_by?: 'name' | 'status' | 'test_coverage' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface TestResultResponse {
  id: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  tests_passed: number;
  tests_failed: number;
  tests_total: number;
  pass_rate: number;
  coverage_percent: number;
  run_duration_seconds: number;
  run_date: string;
  notes: string;
  created_at: string;
}
export interface TestResultCreate {
  application_id: string;
  test_type: TestType;
  tests_passed: number;
  tests_failed: number;
  coverage_percent?: number;
  run_duration_seconds?: number;
  notes?: string;
}
export interface TestResultListParams {
  application_id?: string;
  test_type?: TestType;
  passed?: boolean;
  sort_by?: 'run_date' | 'test_type' | 'coverage_percent';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestResultListResponse {
  items: TestResultResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_waves: number;
  waves_completed: number;
  waves_in_progress: number;
  total_applications: number;
  applications_deployed: number;
  applications_testing: number;
  applications_migrating: number;
  average_test_coverage: number;
  average_lighthouse_score: number;
  recent_test_results: TestResultResponse[];
}