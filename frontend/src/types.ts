export const WAVE_OPTIONS = ['wave_1', 'wave_2', 'wave_3'] as const;
export type Wave = typeof WAVE_OPTIONS[number];
export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'hypercare', 'warranty', 'completed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['unit', 'integration', 'e2e', 'regression', 'performance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['pending', 'passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description?: string;
  wave: Wave;
  status: ApplicationStatus;
  owner?: string;
  repository_url?: string;
  progress_percent: number;
  defect_count: number;
  test_case_count: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: Wave;
  owner?: string;
  repository_url?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: Wave;
  status?: ApplicationStatus;
  owner?: string;
  repository_url?: string;
  progress_percent?: number;
}
export interface ApplicationListParams {
  search?: string;
  wave?: Wave;
  status?: ApplicationStatus;
  sort_by?: 'name' | 'wave' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DefectResponse {
  id: string;
  defect_number: string;
  title: string;
  description?: string;
  application_id: string;
  application_name: string;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by?: string;
  assigned_to?: string;
  steps_to_reproduce?: string;
  resolution_notes?: string;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  title: string;
  description?: string;
  application_id: string;
  severity: DefectSeverity;
  reported_by?: string;
  steps_to_reproduce?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  reported_by?: string;
  assigned_to?: string;
  steps_to_reproduce?: string;
  resolution_notes?: string;
}
export interface DefectListParams {
  search?: string;
  application_id?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  sort_by?: 'title' | 'severity' | 'status' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface DefectListResponse {
  items: DefectResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface TestCaseResponse {
  id: string;
  name: string;
  description?: string;
  application_id: string;
  application_name: string;
  test_type: TestType;
  result: TestResult;
  preconditions?: string;
  test_steps?: string;
  expected_result?: string;
  actual_result?: string;
  executed_by?: string;
  executed_at?: string;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  name: string;
  description?: string;
  application_id: string;
  test_type: TestType;
  preconditions?: string;
  test_steps?: string;
  expected_result?: string;
}
export interface TestCaseUpdate {
  name?: string;
  description?: string;
  test_type?: TestType;
  result?: TestResult;
  preconditions?: string;
  test_steps?: string;
  expected_result?: string;
  actual_result?: string;
  executed_by?: string;
  executed_at?: string;
}
export interface TestCaseListParams {
  search?: string;
  application_id?: string;
  test_type?: TestType;
  result?: TestResult;
  sort_by?: 'name' | 'test_type' | 'result' | 'created_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestCaseListResponse {
  items: TestCaseResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    pending: number;
    in_progress: number;
    testing: number;
    hypercare: number;
    warranty: number;
    completed: number;
  };
  applications_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
  };
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  total_test_cases: number;
  passed_test_cases: number;
  failed_test_cases: number;
}