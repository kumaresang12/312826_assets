export const APPLICATION_STATUS_OPTIONS = ['pending', 'in_progress', 'testing', 'completed', 'warranty'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const DEFECT_SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low'] as const;
export type DefectSeverity = typeof DEFECT_SEVERITY_OPTIONS[number];
export const DEFECT_STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'closed'] as const;
export type DefectStatus = typeof DEFECT_STATUS_OPTIONS[number];
export const TEST_RESULT_OPTIONS = ['pending', 'passed', 'failed', 'skipped'] as const;
export type TestResult = typeof TEST_RESULT_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description: string | null;
  wave: number;
  owner: string | null;
  repository_url: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: number;
  owner?: string;
  repository_url?: string;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: number;
  owner?: string;
  repository_url?: string;
  status?: ApplicationStatus;
}
export interface ApplicationListParams {
  search?: string;
  status?: ApplicationStatus;
  wave?: number;
  sort_by?: 'name' | 'status' | 'wave' | 'created_at';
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
  application_id: string;
  application_name: string;
  title: string;
  description: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  reported_by: string | null;
  assigned_to: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface DefectCreate {
  application_id: string;
  title: string;
  description?: string;
  severity: DefectSeverity;
  reported_by?: string;
}
export interface DefectUpdate {
  title?: string;
  description?: string;
  severity?: DefectSeverity;
  status?: DefectStatus;
  resolution_notes?: string;
  assigned_to?: string;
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
  application_id: string;
  application_name: string;
  name: string;
  description: string | null;
  steps: string | null;
  expected_result: string | null;
  result: TestResult;
  executed_by: string | null;
  executed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  application_id: string;
  name: string;
  description?: string;
  steps?: string;
  expected_result?: string;
}
export interface TestCaseUpdate {
  name?: string;
  description?: string;
  steps?: string;
  expected_result?: string;
  result?: TestResult;
  executed_by?: string;
  notes?: string;
}
export interface TestCaseListParams {
  search?: string;
  application_id?: string;
  result?: TestResult;
  sort_by?: 'name' | 'result' | 'executed_at' | 'created_at';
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
    completed: number;
    warranty: number;
  };
  total_defects: number;
  open_defects: number;
  critical_defects: number;
  total_test_cases: number;
  test_cases_by_result: {
    pending: number;
    passed: number;
    failed: number;
    skipped: number;
  };
}