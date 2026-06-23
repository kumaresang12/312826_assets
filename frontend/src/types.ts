export const FORECAST_STATUS_OPTIONS = ['draft', 'in_review', 'approved', 'archived'] as const;
export type ForecastStatus = typeof FORECAST_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['functional', 'technical', 'security', 'acceptance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const TEST_STATUS_OPTIONS = ['pending', 'in_progress', 'passed', 'failed'] as const;
export type TestStatus = typeof TEST_STATUS_OPTIONS[number];
export const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITY_OPTIONS[number];
export const EXECUTION_STATUS_OPTIONS = ['passed', 'failed'] as const;
export type ExecutionStatus = typeof EXECUTION_STATUS_OPTIONS[number];
export interface ForecastResponse {
  id: string;
  forecast_number: string;
  name: string;
  description?: string;
  business_unit: string;
  forecast_date: string;
  target_value: number;
  currency: string;
  status: ForecastStatus;
  version_count: number;
  created_at: string;
  updated_at: string;
}
export interface ForecastCreate {
  name: string;
  description?: string;
  business_unit: string;
  forecast_date: string;
  target_value: number;
  currency?: string;
}
export interface ForecastUpdate {
  name?: string;
  description?: string;
  business_unit?: string;
  forecast_date?: string;
  target_value?: number;
  currency?: string;
  status?: ForecastStatus;
}
export interface ForecastVersionResponse {
  id: string;
  forecast_id: string;
  version_number: number;
  predicted_value: number;
  variance: number;
  variance_percentage: number;
  assumptions: string;
  methodology?: string;
  confidence_level: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
export interface ForecastVersionCreate {
  predicted_value: number;
  assumptions: string;
  methodology?: string;
  confidence_level?: number;
}
export interface ForecastVersionUpdate {
  predicted_value?: number;
  assumptions?: string;
  methodology?: string;
  confidence_level?: number;
  is_active?: boolean;
}
export interface TestCaseResponse {
  id: string;
  test_case_number: string;
  name: string;
  test_type: TestType;
  description: string;
  expected_result: string;
  forecast_id: string | null;
  forecast_name: string | null;
  priority: Priority;
  status: TestStatus;
  last_executed_at: string | null;
  execution_notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface TestCaseCreate {
  name: string;
  test_type: TestType;
  description: string;
  expected_result: string;
  forecast_id?: string;
  priority?: Priority;
}
export interface TestCaseUpdate {
  name?: string;
  test_type?: TestType;
  description?: string;
  expected_result?: string;
  forecast_id?: string;
  priority?: Priority;
  status?: TestStatus;
}
export interface TestExecutionCreate {
  status: ExecutionStatus;
  execution_notes?: string;
}
export interface ForecastsByStatus {
  draft: number;
  in_review: number;
  approved: number;
  archived: number;
}
export interface TestCasesByStatus {
  pending: number;
  in_progress: number;
  passed: number;
  failed: number;
}
export interface DashboardSummary {
  total_forecasts: number;
  forecasts_by_status: ForecastsByStatus;
  total_test_cases: number;
  test_cases_by_status: TestCasesByStatus;
  test_pass_rate: number;
  recent_forecasts: ForecastResponse[];
}
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ForecastListParams {
  search?: string;
  status?: ForecastStatus;
  business_unit?: string;
  sort_by?: 'name' | 'created_at' | 'forecast_date' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
export interface TestCaseListParams {
  search?: string;
  test_type?: TestType;
  status?: TestStatus;
  forecast_id?: string;
  sort_by?: 'name' | 'created_at' | 'test_type' | 'status';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}