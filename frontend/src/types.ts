export const APPLICATION_STATUS_OPTIONS = ['not_started', 'in_progress', 'dev_complete', 'cutover_ready', 'in_hypercare', 'completed'] as const;
export type ApplicationStatus = typeof APPLICATION_STATUS_OPTIONS[number];
export const TEST_TYPE_OPTIONS = ['load', 'stress', 'endurance'] as const;
export type TestType = typeof TEST_TYPE_OPTIONS[number];
export const BENCHMARK_RESULT_OPTIONS = ['pass', 'fail', 'pending'] as const;
export type BenchmarkResult = typeof BENCHMARK_RESULT_OPTIONS[number];
export const GATE_TYPE_OPTIONS = ['wave_readiness', 'dev_completion', 'pre_cutover', 'hypercare_closure', 'handover'] as const;
export type GateType = typeof GATE_TYPE_OPTIONS[number];
export const DECISION_OPTIONS = ['go', 'no_go', 'pending'] as const;
export type Decision = typeof DECISION_OPTIONS[number];
export interface ApplicationResponse {
  id: string;
  name: string;
  description?: string;
  wave: number;
  java_version: string;
  target_python_version: string;
  repository_url?: string;
  team_lead?: string;
  status: ApplicationStatus;
  unit_test_coverage?: number;
  integration_test_coverage?: number;
  created_at: string;
  updated_at: string;
}
export interface ApplicationCreate {
  name: string;
  description?: string;
  wave: number;
  java_version: string;
  target_python_version: string;
  repository_url?: string;
  team_lead?: string;
  status?: ApplicationStatus;
}
export interface ApplicationUpdate {
  name?: string;
  description?: string;
  wave?: number;
  java_version?: string;
  target_python_version?: string;
  repository_url?: string;
  team_lead?: string;
  status?: ApplicationStatus;
  unit_test_coverage?: number;
  integration_test_coverage?: number;
}
export interface ApplicationListParams {
  search?: string;
  wave?: number;
  status?: ApplicationStatus;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface ApplicationListResponse {
  items: ApplicationResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface BenchmarkResponse {
  id: string;
  application_id: string;
  application_name?: string;
  test_type: TestType;
  java_response_time_p95: number;
  python_response_time_p95: number;
  response_time_variance?: number;
  java_throughput: number;
  python_throughput: number;
  throughput_ratio?: number;
  java_error_rate: number;
  python_error_rate: number;
  result: BenchmarkResult;
  notes?: string;
  executed_at: string;
  created_at: string;
  updated_at: string;
}
export interface BenchmarkCreate {
  application_id: string;
  test_type: TestType;
  java_response_time_p95: number;
  python_response_time_p95: number;
  java_throughput: number;
  python_throughput: number;
  java_error_rate: number;
  python_error_rate: number;
  notes?: string;
}
export interface BenchmarkUpdate {
  test_type?: TestType;
  java_response_time_p95?: number;
  python_response_time_p95?: number;
  java_throughput?: number;
  python_throughput?: number;
  java_error_rate?: number;
  python_error_rate?: number;
  notes?: string;
  result?: BenchmarkResult;
}
export interface BenchmarkListParams {
  application_id?: string;
  test_type?: TestType;
  result?: BenchmarkResult;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface BenchmarkListResponse {
  items: BenchmarkResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface QualityGateResponse {
  id: string;
  application_id: string;
  application_name?: string;
  gate_type: GateType;
  decision: Decision;
  decided_by?: string;
  evidence_summary?: string;
  blockers?: string;
  decided_at: string;
  created_at: string;
  updated_at: string;
}
export interface QualityGateCreate {
  application_id: string;
  gate_type: GateType;
  decision: Decision;
  decided_by?: string;
  evidence_summary?: string;
  blockers?: string;
}
export interface QualityGateUpdate {
  gate_type?: GateType;
  decision?: Decision;
  decided_by?: string;
  evidence_summary?: string;
  blockers?: string;
}
export interface QualityGateListParams {
  application_id?: string;
  gate_type?: GateType;
  decision?: Decision;
  sort_by?: string;
  order?: string;
  page?: number;
  page_size?: number;
}
export interface QualityGateListResponse {
  items: QualityGateResponse[];
  total: number;
  page: number;
  page_size: number;
}
export interface DashboardSummary {
  total_applications: number;
  applications_by_status: {
    not_started: number;
    in_progress: number;
    dev_complete: number;
    cutover_ready: number;
    in_hypercare: number;
    completed: number;
  };
  applications_by_wave: {
    wave_1: number;
    wave_2: number;
    wave_3: number;
    wave_4: number;
    wave_5: number;
  };
  benchmark_pass_rate: number;
  recent_quality_gates: QualityGateResponse[];
  avg_test_coverage: number;
}