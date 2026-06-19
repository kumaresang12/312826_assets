export const VALIDATION_RUN_STATUS_OPTIONS = ['pending', 'running', 'passed', 'failed', 'cancelled'] as const;
export type ValidationRunStatus = typeof VALIDATION_RUN_STATUS_OPTIONS[number];
export const VALIDATION_TYPE_OPTIONS = ['data_reconciliation', 'feature_parity', 'load_test', 'integration'] as const;
export type ValidationType = typeof VALIDATION_TYPE_OPTIONS[number];
export const PERFORMANCE_TEST_STATUS_OPTIONS = ['pending', 'running', 'completed', 'failed'] as const;
export type PerformanceTestStatus = typeof PERFORMANCE_TEST_STATUS_OPTIONS[number];
export const CUTOVER_EVENT_STATUS_OPTIONS = ['scheduled', 'in_progress', 'completed', 'rolled_back', 'failed'] as const;
export type CutoverEventStatus = typeof CUTOVER_EVENT_STATUS_OPTIONS[number];
export const DATA_RECONCILIATION_STATUS_OPTIONS = ['pending', 'in_progress', 'passed', 'failed'] as const;
export type DataReconciliationStatus = typeof DATA_RECONCILIATION_STATUS_OPTIONS[number];

export interface ErrorResponse {
  status_code: number;
  error_type: string;
  message: string;
  details?: Record<string, unknown> | null;
}

export interface ValidationRunCreate {
  name: string;
  validation_type: ValidationType;
  description?: string | null;
  target_components?: string[];
  expected_record_count?: number | null;
}

export interface ValidationRunUpdate {
  name?: string;
  description?: string | null;
  target_components?: string[];
  expected_record_count?: number | null;
}

export interface ValidationRunResponse {
  id: string;
  run_number: string;
  name: string;
  validation_type: ValidationType;
  status: ValidationRunStatus;
  description: string | null;
  target_components: string[];
  expected_record_count: number | null;
  actual_record_count: number | null;
  discrepancy_count: number | null;
  pass_rate_percent: number | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface ValidationRunListParams {
  status?: ValidationRunStatus;
  validation_type?: ValidationType;
  search?: string;
  sort_by?: 'created_at' | 'started_at' | 'completed_at' | 'name';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface ValidationRunListResponse {
  items: ValidationRunResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PerformanceTestCreate {
  name: string;
  description?: string | null;
  concurrent_users: number;
  duration_seconds: number;
  target_latency_ms?: number;
  target_throughput_rps?: number;
}

export interface PerformanceTestUpdate {
  name?: string;
  description?: string | null;
  concurrent_users?: number;
  duration_seconds?: number;
  target_latency_ms?: number;
  target_throughput_rps?: number;
}

export interface PerformanceTestResponse {
  id: string;
  test_number: string;
  name: string;
  description: string | null;
  status: PerformanceTestStatus;
  concurrent_users: number;
  duration_seconds: number;
  target_latency_ms: number;
  target_throughput_rps: number;
  p50_latency_ms: number | null;
  p95_latency_ms: number | null;
  p99_latency_ms: number | null;
  throughput_rps: number | null;
  error_rate_percent: number | null;
  total_requests: number | null;
  failed_requests: number | null;
  latency_target_met: boolean | null;
  throughput_target_met: boolean | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface PerformanceTestListParams {
  status?: PerformanceTestStatus;
  target_met?: boolean;
  search?: string;
  sort_by?: 'created_at' | 'started_at' | 'p99_latency_ms' | 'throughput_rps';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface PerformanceTestListResponse {
  items: PerformanceTestResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CutoverEventCreate {
  name: string;
  description?: string | null;
  scheduled_at: string;
  downtime_window_minutes: number;
  rollback_deadline_minutes?: number;
}

export interface CutoverEventUpdate {
  name?: string;
  description?: string | null;
  scheduled_at?: string;
  downtime_window_minutes?: number;
  rollback_deadline_minutes?: number;
}

export interface CutoverEventResponse {
  id: string;
  event_number: string;
  name: string;
  description: string | null;
  status: CutoverEventStatus;
  scheduled_at: string;
  started_at: string | null;
  completed_at: string | null;
  downtime_window_minutes: number;
  actual_downtime_minutes: number | null;
  rollback_deadline_minutes: number;
  rollback_reason: string | null;
  data_reconciliation_status: DataReconciliationStatus | null;
  records_validated: number | null;
  records_discrepant: number | null;
  created_at: string;
  updated_at: string;
}

export interface CutoverEventListParams {
  status?: CutoverEventStatus;
  search?: string;
  sort_by?: 'created_at' | 'scheduled_at' | 'started_at';
  order?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}

export interface CutoverEventListResponse {
  items: CutoverEventResponse[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardSummary {
  total_validation_runs: number;
  passed_validations: number;
  failed_validations: number;
  running_validations: number;
  total_performance_tests: number;
  tests_meeting_targets: number;
  latest_p99_latency_ms: number | null;
  latest_throughput_rps: number | null;
  total_cutover_events: number;
  completed_cutovers: number;
  rollbacks_count: number;
  next_scheduled_cutover: string | null;
  overall_readiness_percent: number;
}

export interface RollbackRequest {
  reason: string;
}